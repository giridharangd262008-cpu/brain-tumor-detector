import os
import sys
import sqlite3
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import check_password_hash, generate_password_hash

# Add parent directory to path to import backend modules cleanly
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.append(BACKEND_DIR)

import database
import model
import pdf_generator

app = Flask(__name__, static_folder='static', static_url_path='')
app.secret_key = os.environ.get('SECRET_KEY', 'neuroscan-secret-clinical-key-2026')

CORS(app, supports_credentials=True) # Enable Cross-Origin Resource Sharing with credentials support

# Flask-Login setup
login_manager = LoginManager()
login_manager.init_app(app)

@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"error": "Unauthorized access. Please log in first."}), 401

class User(UserMixin):
    def __init__(self, id, username, password_hash, role):
        self.id = id
        self.username = username
        self.password_hash = password_hash
        self.role = role

@login_manager.user_loader
def load_user(user_id):
    u = database.get_user_by_id(user_id)
    if u:
        return User(u['id'], u['username'], u['password_hash'], u['role'])
    return None

# Initialize SQLite database
database.init_db()

@app.route('/')
def index():
    """Serve main static frontend index.html"""
    return app.send_static_file('index.html')

# --- Authentication API Endpoints ---
@app.route('/api/login', methods=['POST'])
def login():
    """Authenticate user with username and password"""
    data = request.get_json(silent=True) or request.form
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    user_data = database.get_user_by_username(username)
    if not user_data or not check_password_hash(user_data['password_hash'], password):
        return jsonify({"error": "Invalid username or password"}), 401

    user = User(user_data['id'], user_data['username'], user_data['password_hash'], user_data['role'])
    login_user(user, remember=True)

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role
        }
    })

@app.route('/api/logout', methods=['POST', 'GET'])
@login_required
def logout():
    """Log out current authenticated user"""
    logout_user()
    return jsonify({"message": "Logged out successfully"})

@app.route('/api/me', methods=['GET'])
def get_current_user():
    """Check current user authentication session status"""
    if current_user.is_authenticated:
        return jsonify({
            "authenticated": True,
            "user": {
                "id": current_user.id,
                "username": current_user.username,
                "role": current_user.role
            }
        })
    return jsonify({"authenticated": False})

@app.route('/api/register', methods=['POST'])
@login_required
def register():
    """Register a new doctor or admin user (Admin-Only endpoint)"""
    if current_user.role != 'admin':
        return jsonify({"error": "Forbidden: Admin role required to register users."}), 403

    data = request.get_json(silent=True) or request.form
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    role = data.get('role', 'doctor').strip().lower()

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    if role not in ['admin', 'doctor']:
        return jsonify({"error": "Role must be 'admin' or 'doctor'"}), 400

    if database.get_user_by_username(username):
        return jsonify({"error": f"Username '{username}' already exists."}), 400

    password_hash = generate_password_hash(password)
    user_id = database.create_user(username, password_hash, role)

    return jsonify({
        "message": f"User '{username}' with role '{role}' registered successfully",
        "user": {
            "id": user_id,
            "username": username,
            "role": role
        }
    }), 201

# --- Protected Clinical API Endpoints ---
@app.route('/api/predict', methods=['POST'])
@login_required
def predict():
    """
    Run brain tumor analysis:
    1. Parse patient and scan inputs
    2. Run ResNet18 model inference and Grad-CAM
    3. Save results to database linked to current_user
    """
    if 'image' not in request.files:
        return jsonify({"error": "No image file provided"}), 400
        
    image_file = request.files['image']
    patient_id = request.form.get('patient_id', '').strip()
    name = request.form.get('name', '').strip()
    age_str = request.form.get('age', '').strip()
    gender = request.form.get('gender', '').strip()
    notes = request.form.get('notes', '').strip()

    if not patient_id or not name:
        return jsonify({"error": "Patient ID and Patient Name are required"}), 400

    try:
        age = int(age_str) if age_str else None
    except ValueError:
        return jsonify({"error": "Age must be an integer"}), 400

    try:
        # Read image bytes
        image_bytes = image_file.read()
        filename = getattr(image_file, 'filename', '')
        
        # Run model & CV analysis
        analysis_result = model.analyze_mri(image_bytes, filename=filename)
        
        # Calculate RECIST 1.1 Progression Status based on patient's prior scans
        prior_history = database.get_patient_history(patient_id=patient_id, role='admin')
        recist_status = "Baseline (Initial Scan)"
        if prior_history and len(prior_history) > 0:
            last_scan = prior_history[0]
            last_area = last_scan.get("area_cm2") or 0.0
            curr_area = analysis_result["area_cm2"]
            
            if last_scan.get("prediction") == "Healthy (No Tumor)" and analysis_result["raw_prediction_class"] != "Healthy":
                recist_status = "PD (New Lesion Detected)"
            elif last_area > 0 and analysis_result["raw_prediction_class"] == "Healthy":
                recist_status = "CR (Complete Response)"
            elif last_area > 0:
                pct = ((curr_area - last_area) / last_area) * 100
                if pct >= 20.0:
                    recist_status = f"PD (+{round(pct, 1)}% Progression)"
                elif pct <= -30.0:
                    recist_status = f"PR ({round(pct, 1)}% Reduction)"
                else:
                    recist_status = f"SD ({'+' if pct > 0 else ''}{round(pct, 1)}% Stable)"
            elif curr_area > 0:
                recist_status = "PD (Lesion Progression)"
            else:
                recist_status = "SD (Stable Normal)"
                
        analysis_result["recist_status"] = recist_status

        # Save patient details (insert or update)
        database.save_patient(patient_id, name, age, gender)
        
        # Save scan details to database linked to current authenticated user
        import json
        impression_json = json.dumps(analysis_result.get("clinical_impression", {}))
        scan_id = database.save_scan(
            patient_id=patient_id,
            prediction=analysis_result["prediction"],
            confidence=analysis_result["confidence"],
            occupancy=analysis_result["occupancy"],
            severity=analysis_result["severity"],
            lobe=analysis_result["lobe"],
            notes=notes,
            raw_path=analysis_result["raw_image"],       # Base64 raw image
            heatmap_path=analysis_result["heatmap_image"],# Base64 heatmap image
            created_by=current_user.username,
            area_cm2=analysis_result["area_cm2"],
            recist_status=recist_status,
            impression=impression_json,
            gradcam_plus_path=analysis_result.get("gradcam_plus_image")
        )
        
        # Append database scan_id & creator to response
        analysis_result["scan_id"] = scan_id
        analysis_result["patient_id"] = patient_id
        analysis_result["name"] = name
        analysis_result["age"] = age
        analysis_result["gender"] = gender
        analysis_result["created_by"] = current_user.username
        analysis_result["date"] = "Just Now" # Will be refreshed on history fetch
        
        return jsonify(analysis_result)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Internal Server Error: {str(e)}"}), 500

@app.route('/api/compare', methods=['POST'])
@login_required
def compare():
    """
    Compare two MRI scans:
    - Clinicians can compare two uploaded files directly (previous vs current).
    - Or compare a newly uploaded current scan with the patient's last scan in SQLite.
    """
    patient_id = request.form.get('patient_id', '').strip()
    
    # 1. Direct files upload comparison (most visual for live demo)
    if 'previous_image' in request.files and 'current_image' in request.files:
        prev_file = request.files['previous_image']
        curr_file = request.files['current_image']
        
        try:
            prev_result = model.analyze_mri(prev_file.read())
            curr_result = model.analyze_mri(curr_file.read())
            
            # Calculate growth
            prev_area = prev_result["area_cm2"]
            curr_area = curr_result["area_cm2"]
            
            if prev_result["raw_prediction_class"] == "Healthy":
                # Healthy to tumor
                growth_rate = 100.0 if curr_result["raw_prediction_class"] != "Healthy" else 0.0
            elif prev_area == 0:
                growth_rate = 100.0 if curr_area > 0 else 0.0
            else:
                growth_rate = ((curr_area - prev_area) / prev_area) * 100
            
            return jsonify({
                "patient_id": patient_id or "Comparison Scan",
                "previous": prev_result,
                "current": curr_result,
                "growth_rate": round(growth_rate, 2)
            })
        except Exception as e:
            return jsonify({"error": f"Failed to compare uploaded scans: {str(e)}"}), 500
            
    # 2. Database-driven comparison (compares new upload to previous db scan)
    if 'current_image' in request.files and patient_id:
        curr_file = request.files['current_image']
        try:
            # Query history to find most recent scan accessible to this user
            history = database.get_patient_history(
                patient_id=patient_id,
                created_by=current_user.username,
                role=current_user.role
            )
            if not history:
                return jsonify({"error": f"No previous scans found for patient {patient_id} in database."}), 404
                
            prev_scan = history[0] # most recent database entry
            curr_result = model.analyze_mri(curr_file.read())
            
            prev_area = prev_scan["area_cm2"]
            curr_area = curr_result["area_cm2"]
            
            if prev_scan["prediction"] == "Healthy (No Tumor)":
                growth_rate = 100.0 if curr_result["raw_prediction_class"] != "Healthy" else 0.0
            elif prev_area == 0:
                growth_rate = 100.0 if curr_area > 0 else 0.0
            else:
                growth_rate = ((curr_area - prev_area) / prev_area) * 100
                
            # Construct a response standardizing the previous db scan to match model output
            previous_mock = {
                "prediction": prev_scan["prediction"],
                "confidence": prev_scan["confidence"],
                "occupancy": prev_scan["occupancy"],
                "area_cm2": prev_scan["area_cm2"],
                "severity": prev_scan["severity"],
                "lobe": prev_scan["lobe"],
                "raw_image": prev_scan["raw_path"],
                "heatmap_image": prev_scan["heatmap_path"],
                "date": prev_scan["date"]
            }
            
            return jsonify({
                "patient_id": patient_id,
                "previous": previous_mock,
                "current": curr_result,
                "growth_rate": round(growth_rate, 2)
            })
        except Exception as e:
            return jsonify({"error": f"Failed to compare against history: {str(e)}"}), 500

    return jsonify({"error": "Provide either (previous_image AND current_image) OR (current_image AND patient_id)"}), 400

@app.route('/api/history', methods=['GET'])
@login_required
def get_history():
    """
    Retrieve database scan history.
    - Doctors see only scans created by themselves.
    - Admins see all scans across all users.
    """
    patient_id = request.args.get('patient_id')
    try:
        if patient_id:
            data = database.get_patient_history(
                patient_id=patient_id,
                created_by=current_user.username,
                role=current_user.role
            )
        else:
            data = database.get_all_scans(
                created_by=current_user.username,
                role=current_user.role
            )
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/download_report/<int:scan_id>', methods=['GET'])
@login_required
def download_report(scan_id):
    """
    Generate PDF report for scan_id using ReportLab, 
    and send it as a file download.
    Checks permissions: doctors can only download reports for scans they created.
    """
    try:
        scan_data = database.get_scan_by_id(scan_id)
        if not scan_data:
            return "Scan report not found in database", 404
            
        # Role-based check
        if current_user.role == 'doctor' and scan_data.get('created_by') and scan_data['created_by'] != current_user.username:
            return "Forbidden: You can only download reports for scans you created.", 403

        scan_dict = dict(scan_data)
        
        # Map database column names to the keys pdf_generator expects
        scan_dict['raw_image'] = scan_dict.get('raw_path', '')
        scan_dict['heatmap_image'] = scan_dict.get('heatmap_path', '')
        scan_dict['gradcam_plus_image'] = scan_dict.get('gradcam_plus_path', '')
        if scan_dict.get('impression'):
            try:
                import json
                scan_dict['clinical_impression'] = json.loads(scan_dict['impression'])
            except Exception:
                pass
        
        # Temp file path
        report_filename = f"PatientReport_{scan_dict['patient_id']}_{scan_id}.pdf"
        temp_pdf_path = os.path.join(BACKEND_DIR, report_filename)
        
        # Generate the PDF
        pdf_generator.create_report_pdf(scan_dict, temp_pdf_path)
        
        # Send back to browser
        return send_file(
            temp_pdf_path,
            as_attachment=True,
            download_name=report_filename,
            mimetype='application/pdf'
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return f"Error generating report: {str(e)}", 500

@app.route('/api/export_csv', methods=['GET'])
@login_required
def export_csv():
    """Export clinical scan records as a CSV file"""
    import csv
    import io
    from flask import Response
    
    scans = database.get_all_scans(created_by=current_user.username, role=current_user.role)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Scan ID", "Patient ID", "Patient Name", "Age", "Gender", 
        "Date", "Prediction", "Confidence %", "Occupancy %", "Tumor Area cm2",
        "Severity", "RECIST 1.1", "Lobe Location", "Created By", "Clinical Notes"
    ])
    for s in scans:
        writer.writerow([
            s.get("id"), s.get("patient_id"), s.get("name"), s.get("age"), s.get("gender"),
            s.get("date"), s.get("prediction"), s.get("confidence"), s.get("occupancy"), s.get("area_cm2"),
            s.get("severity"), s.get("recist_status", "Baseline"), s.get("lobe"), s.get("created_by"), s.get("notes")
        ])
    output.seek(0)
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment;filename=NeuroScan_Patient_Directory.csv"}
    )

@app.route('/api/export_fhir/<int:scan_id>', methods=['GET'])
@login_required
def export_fhir(scan_id):
    """Export standardized HL7 FHIR DiagnosticReport JSON resource"""
    scan = database.get_scan_by_id(scan_id)
    if not scan:
        return jsonify({"error": "Scan not found"}), 404
        
    fhir_resource = {
        "resourceType": "DiagnosticReport",
        "id": f"neuroscan-{scan_id}",
        "status": "final",
        "category": [{
            "coding": [{
                "system": "http://terminology.hl7.org/CodeSystem/v2-0074",
                "code": "RAD",
                "display": "Radiology"
            }]
        }],
        "code": {
            "coding": [{
                "system": "http://loinc.org",
                "code": "247-4",
                "display": "MRI Brain with & without contrast"
            }],
            "text": "NeuroScan AI-Assisted MRI Brain Analysis"
        },
        "subject": {
            "reference": f"Patient/{scan.get('patient_id')}",
            "display": scan.get('name')
        },
        "effectiveDateTime": scan.get('date'),
        "conclusion": f"Diagnostic AI Prediction: {scan.get('prediction')} ({scan.get('severity')}). Estimated tumor area: {scan.get('area_cm2', 0)} cm2.",
        "conclusionCode": [{
            "coding": [{
                "system": "http://snomed.info/sct",
                "code": "126952004",
                "display": "Brain Neoplasm"
            }]
        }],
        "result": [
            {
                "display": "Primary Prediction",
                "valueString": scan.get('prediction')
            },
            {
                "display": "Model Confidence",
                "valueQuantity": {"value": scan.get('confidence'), "unit": "%"}
            },
            {
                "display": "Cranial Occupancy",
                "valueQuantity": {"value": scan.get('occupancy'), "unit": "%"}
            },
            {
                "display": "Tumor Cross-Sectional Area",
                "valueQuantity": {"value": scan.get('area_cm2', 0), "unit": "cm2"}
            },
            {
                "display": "Anatomical Lobe",
                "valueString": scan.get('lobe')
            },
            {
                "display": "RECIST 1.1 Category",
                "valueString": scan.get('recist_status', 'Baseline')
            }
        ]
    }
    return jsonify(fhir_resource)

if __name__ == '__main__':
    # Default local clinical server runs on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)


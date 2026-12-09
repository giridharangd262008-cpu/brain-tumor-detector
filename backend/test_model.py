import os
import sys
import unittest
from PIL import Image
from io import BytesIO

# Add backend dir to system path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import init_model
import model
import database

class TestBrainTumorSystem(unittest.TestCase):
    
    @classmethod
    def setUpClass(cls):
        # Delete old database file if exists to ensure clean test state
        db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "brain_tumor.db")
        if os.path.exists(db_path):
            try:
                os.remove(db_path)
            except Exception as e:
                print(f"Could not remove old test database: {e}")
        # 1. Initialize weights
        init_model.init_weights()
        # 2. Initialize database
        database.init_db()
        
    def test_database_operations(self):
        # Test saving and retrieving patient
        patient_id = "TEST-PT-99"
        database.save_patient(patient_id, "Test Subject", 50, "Male")
        
        # Test saving scan
        scan_id = database.save_scan(
            patient_id=patient_id,
            prediction="Glioma",
            confidence=95.5,
            occupancy=5.4,
            severity="Medium Risk",
            lobe="Left Frontal Lobe",
            notes="Test notes",
            raw_path="data:image/png;base64,rawtest",
            heatmap_path="data:image/png;base64,maptest"
        )
        
        self.assertIsNotNone(scan_id)
        
        # Test retrieving scan
        scan = database.get_scan_by_id(scan_id)
        self.assertIsNotNone(scan)
        self.assertEqual(scan["name"], "Test Subject")
        self.assertEqual(scan["prediction"], "Glioma")
        
        # Test retrieving patient history
        history = database.get_patient_history(patient_id)
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["id"], scan_id)

    def test_model_analysis(self):
        # Create a synthetic 224x224 grayscale PIL image with a bright spot (simulating a tumor)
        img = Image.new("L", (224, 224), color=20)
        
        # Draw a bright spot
        from PIL import ImageDraw
        draw = ImageDraw.Draw(img)
        draw.ellipse([80, 80, 110, 110], fill=240) # bright tumor-like circle
        
        # Convert to RGB and bytes
        rgb_img = img.convert("RGB")
        img_bytes_io = BytesIO()
        rgb_img.save(img_bytes_io, format="PNG")
        image_bytes = img_bytes_io.getvalue()
        
        # Run analysis
        result = model.analyze_mri(image_bytes)
        
        # Check structure
        self.assertIn("prediction", result)
        self.assertIn("confidence", result)
        self.assertIn("occupancy", result)
        self.assertIn("area_cm2", result)
        self.assertIn("severity", result)
        self.assertIn("lobe", result)
        self.assertIn("raw_image", result)
        self.assertIn("heatmap_image", result)
        self.assertIn("gradcam_plus_image", result)
        self.assertIn("contour_image", result)
        self.assertIn("clinical_impression", result)
        self.assertIn("dicom_meta", result)
        self.assertIn("multislice_stack", result)
        self.assertIn("volumetric_3d_cm3", result)
        self.assertIn("is_valid_mri", result)
        
        # Verify clinical impression subfields
        imp = result["clinical_impression"]
        self.assertIn("primary", imp)
        self.assertIn("findings", imp)
        self.assertIn("differential", imp)
        self.assertIn("recommendations", imp)
        
        # Check that metrics are populated correctly
        self.assertGreater(result["confidence"], 0)
        self.assertLessEqual(result["confidence"], 100)
        self.assertGreater(result["occupancy"], 0)
        self.assertGreater(result["area_cm2"], 0)
        self.assertNotEqual(result["lobe"], "N/A (Healthy)")
        
        # Verify base64 images
        self.assertTrue(result["raw_image"].startswith("data:image/png;base64,"))
        self.assertTrue(result["heatmap_image"].startswith("data:image/png;base64,"))
        self.assertTrue(result["gradcam_plus_image"].startswith("data:image/png;base64,"))
        self.assertTrue(result["contour_image"].startswith("data:image/png;base64,"))

if __name__ == "__main__":
    unittest.main()

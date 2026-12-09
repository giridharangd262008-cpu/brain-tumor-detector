# NeuroScan — Brain Tumor MRI Detection System

An AI-assisted clinical web application for detecting and classifying brain tumors from MRI and DICOM scans using a PyTorch ResNet-18 model with Grad-CAM visual explainability.

![NeuroScan Screenshot](screenshot.png)

## Features

- **4-Class MRI Classification:** Classifies scans into `Glioma`, `Meningioma`, `Pituitary Tumor`, or `Healthy (No Tumor)` using a fine-tuned ResNet-18 model (`backend/brain_tumor_resnet18.pth`).
- **Grad-CAM Explainability:** Generates class activation heatmaps highlighting regions influencing the model's prediction.
- **DICOM Support:** Accepts standard image uploads as well as clinical `.dcm` DICOM files via `pydicom` (sample scan included: `sample_clinical_brain.dcm`).
- **Role-Based Access Control:** Session-based authentication with `Flask-Login` supporting `admin` and `doctor` roles.
- **Clinical Reporting & Interoperability:**
  - Generates downloadable PDF diagnostic reports (`ReportLab`).
  - Exports structured FHIR `DiagnosticReport` JSON payloads.
  - Persists patient scan history in SQLite.

## Tech Stack

- **Backend:** Python, Flask, Flask-Login, Flask-CORS, SQLite
- **Deep Learning & Imaging:** PyTorch, Torchvision (ResNet-18), OpenCV, Pillow, NumPy, PyDICOM
- **Reporting:** ReportLab
- **Frontend:** HTML, CSS, JavaScript (`backend/static/`)

## Project Structure

```text
brain-tumor-detector/
├── backend/
│   ├── app.py                     # Flask API & auth/clinical routes
│   ├── model.py                   # ResNet-18 inference & Grad-CAM
│   ├── database.py                # SQLite schema & queries
│   ├── pdf_generator.py           # ReportLab PDF report builder
│   ├── init_model.py              # Model initialization helper
│   ├── test_model.py              # Model test script
│   ├── brain_tumor_resnet18.pth   # Pretrained ResNet-18 weights
│   └── static/                    # Frontend UI (index.html, script.js, style.css)
├── colab/
│   └── train_brain_tumor.ipynb    # Colab training notebook
├── download_dataset.py            # Dataset download helper
├── sample_clinical_brain.dcm      # Sample DICOM scan
├── screenshot.png                 # Application preview
└── requirements.txt
```

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/giridharangd262008-cpu/brain-tumor-detector.git
   cd brain-tumor-detector
   ```

2. **Create and activate a virtual environment**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the application**
   ```bash
   python backend/app.py
   ```
   Open `http://127.0.0.1:5000` in your browser.

> **Note:** Set the `SECRET_KEY` environment variable in production instead of using the default development key.

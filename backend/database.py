import sqlite3
import os
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "brain_tumor.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create patients table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        age INTEGER,
        gender TEXT
    )
    """)
    
    # Create users table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL
    )
    """)

    # Create scans table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS scans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient_id TEXT NOT NULL,
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        prediction TEXT NOT NULL,
        confidence REAL NOT NULL,
        occupancy REAL NOT NULL,
        severity TEXT NOT NULL,
        lobe TEXT NOT NULL,
        notes TEXT,
        raw_path TEXT NOT NULL,
        heatmap_path TEXT NOT NULL,
        created_by TEXT,
        area_cm2 REAL,
        recist_status TEXT,
        impression TEXT,
        gradcam_plus_path TEXT,
        FOREIGN KEY (patient_id) REFERENCES patients (patient_id)
    )
    """)
    
    # Check if newly added columns exist in case scans table was created previously
    cursor.execute("PRAGMA table_info(scans)")
    columns = [row['name'] for row in cursor.fetchall()]
    new_cols = [
        ('created_by', 'TEXT'),
        ('area_cm2', 'REAL'),
        ('recist_status', 'TEXT'),
        ('impression', 'TEXT'),
        ('gradcam_plus_path', 'TEXT')
    ]
    for col_name, col_type in new_cols:
        if col_name not in columns:
            try:
                cursor.execute(f"ALTER TABLE scans ADD COLUMN {col_name} {col_type}")
            except sqlite3.OperationalError:
                pass

    # Seed default admin and doctor accounts if users table is empty
    cursor.execute("SELECT COUNT(*) as count FROM users")
    if cursor.fetchone()['count'] == 0:
        cursor.execute(
            "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
            ('admin', generate_password_hash('admin123'), 'admin')
        )
        cursor.execute(
            "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
            ('doctor', generate_password_hash('doctor123'), 'doctor')
        )

    conn.commit()
    conn.close()

# --- User Management Database Helpers ---
def create_user(username, password_hash, role):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
            (username, password_hash, role)
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()

def get_user_by_username(username):
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()

def get_user_by_id(user_id):
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()

def save_patient(patient_id, name, age, gender):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT OR IGNORE INTO patients (patient_id, name, age, gender) VALUES (?, ?, ?, ?)",
            (patient_id, name, age, gender)
        )
        # In case the patient already exists, update their details
        cursor.execute(
            "UPDATE patients SET name = ?, age = ?, gender = ? WHERE patient_id = ?",
            (name, age, gender, patient_id)
        )
        conn.commit()
    finally:
        conn.close()

def save_scan(patient_id, prediction, confidence, occupancy, severity, lobe, notes, raw_path, heatmap_path, created_by=None, area_cm2=0.0, recist_status="Baseline", impression=None, gradcam_plus_path=None):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
        INSERT INTO scans (patient_id, prediction, confidence, occupancy, severity, lobe, notes, raw_path, heatmap_path, created_by, area_cm2, recist_status, impression, gradcam_plus_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (patient_id, prediction, confidence, occupancy, severity, lobe, notes, raw_path, heatmap_path, created_by, area_cm2, recist_status, impression, gradcam_plus_path))
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()

def get_scan_by_id(scan_id):
    conn = get_db_connection()
    try:
        row = conn.execute("""
            SELECT s.*, p.name, p.age, p.gender 
            FROM scans s 
            JOIN patients p ON s.patient_id = p.patient_id 
            WHERE s.id = ?
        """, (scan_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()

def get_patient_history(patient_id, created_by=None, role='admin'):
    conn = get_db_connection()
    try:
        if role == 'doctor' and created_by:
            rows = conn.execute("""
                SELECT s.*, p.name, p.age, p.gender 
                FROM scans s 
                JOIN patients p ON s.patient_id = p.patient_id 
                WHERE s.patient_id = ? AND s.created_by = ?
                ORDER BY s.date DESC
            """, (patient_id, created_by)).fetchall()
        else:
            rows = conn.execute("""
                SELECT s.*, p.name, p.age, p.gender 
                FROM scans s 
                JOIN patients p ON s.patient_id = p.patient_id 
                WHERE s.patient_id = ? 
                ORDER BY s.date DESC
            """, (patient_id,)).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

def get_all_scans(created_by=None, role='admin'):
    conn = get_db_connection()
    try:
        if role == 'doctor' and created_by:
            rows = conn.execute("""
                SELECT s.*, p.name, p.age, p.gender 
                FROM scans s 
                JOIN patients p ON s.patient_id = p.patient_id 
                WHERE s.created_by = ?
                ORDER BY s.date DESC
            """, (created_by,)).fetchall()
        else:
            rows = conn.execute("""
                SELECT s.*, p.name, p.age, p.gender 
                FROM scans s 
                JOIN patients p ON s.patient_id = p.patient_id 
                ORDER BY s.date DESC
            """).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

def get_last_scan_before(patient_id, current_scan_id):
    conn = get_db_connection()
    try:
        # Get the most recent scan for this patient before the current_scan_id
        row = conn.execute("""
            SELECT * FROM scans 
            WHERE patient_id = ? AND id < ? 
            ORDER BY id DESC LIMIT 1
        """, (patient_id, current_scan_id)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


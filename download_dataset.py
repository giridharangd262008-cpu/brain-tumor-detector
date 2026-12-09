import os
import urllib.request
import zipfile
import shutil

url = "https://github.com/SartajBhuvaji/Brain-Tumor-Classification-DataSet/archive/refs/heads/master.zip"
zip_path = "dataset.zip"
extract_path = "."

def download_and_extract():
    print("Downloading brain tumor MRI dataset (approx. 80MB)...")
    try:
        # Download ZIP file
        urllib.request.urlretrieve(url, zip_path)
        print("Download complete. Extracting files...")
        
        # Extract ZIP file
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(extract_path)
        
        # Clean up ZIP file
        if os.path.exists(zip_path):
            os.remove(zip_path)
            
        old_folder = "Brain-Tumor-Classification-DataSet-master"
        new_folder = "brain_tumor_data"
        
        # Rename or merge to target folder
        if os.path.exists(old_folder):
            if os.path.exists(new_folder):
                shutil.rmtree(new_folder)
            os.rename(old_folder, new_folder)
            print("\nSuccess: Dataset downloaded and extracted to './brain_tumor_data/'")
            print("Structure:")
            print("  ./brain_tumor_data/Training/")
            print("  ./brain_tumor_data/Testing/")
        else:
            print(f"Error: Could not locate extracted folder '{old_folder}'")
            
    except Exception as e:
        print(f"\nFailed to download dataset: {e}")
        # Clean up zip if failed
        if os.path.exists(zip_path):
            os.remove(zip_path)

if __name__ == "__main__":
    download_and_extract()

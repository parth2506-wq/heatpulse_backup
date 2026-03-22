import zipfile
import os

def zipdir(path, ziph):
    for root, dirs, files in os.walk(path):
        # Exclude massive or unnecessary directories
        if 'node_modules' in dirs:
            dirs.remove('node_modules')
        if '.git' in dirs:
            dirs.remove('.git')
        if 'dist' in dirs:
            dirs.remove('dist')
            
        for file in files:
            file_path = os.path.join(root, file)
            # Make the zip paths relative to the frontend directory itself
            arcname = os.path.join('frontend', os.path.relpath(file_path, path))
            ziph.write(file_path, arcname)

if __name__ == '__main__':
    zip_path = 'frontend_for_claude.zip'
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        zipdir('frontend', zipf)
    print(f"Successfully created {zip_path}")

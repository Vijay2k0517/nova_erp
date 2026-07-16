import os
import shutil
from datetime import datetime, timezone
from fastapi import UploadFile

class StorageService:
    # Set the target folder inside backend root directory
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")

    @classmethod
    async def save_file(cls, file: UploadFile, subfolder: str = "") -> str:
        """
        Saves a FastAPI UploadFile to local system directory.
        Returns a relative access path.
        """
        # Initialize target directories
        target_folder = os.path.join(cls.UPLOAD_DIR, subfolder) if subfolder else cls.UPLOAD_DIR
        os.makedirs(target_folder, exist_ok=True)

        # Make file name secure and unique
        original_name = file.filename or "document.bin"
        safe_name = "".join(c for c in original_name if c.isalnum() or c in "._-").strip()
        timestamp = int(datetime.now(timezone.utc).timestamp())
        unique_name = f"{timestamp}_{safe_name}"
        
        file_path = os.path.join(target_folder, unique_name)
        
        # Resolve target stream read-write
        with open(file_path, "wb") as buffer:
            # Run file stream copy synchronously to avoid blockages
            shutil.copyfileobj(file.file, buffer)
            
        # Format relative URL mapping
        relative_path = f"/uploads/{subfolder}/{unique_name}" if subfolder else f"/uploads/{unique_name}"
        return relative_path

    @classmethod
    def delete_file(cls, relative_path: str) -> bool:
        """
        Removes file from disk if it exists.
        """
        if not relative_path:
            return False
        clean_path = relative_path.lstrip("/")
        full_path = os.path.join(cls.BASE_DIR, clean_path)
        if os.path.exists(full_path) and os.path.isfile(full_path):
            try:
                os.remove(full_path)
                return True
            except OSError:
                return False
        return False

import os
from pathlib import Path
import shutil
from tqdm import tqdm


begin_path = "/home/ehof/code/new_game/ref_look/scrapedFiles"
end_path = Path("/home/ehof/code/new_game/ref_look/cache")
for file in tqdm(os.listdir(begin_path)):
    #PS-NAME-dddd-dddd.html to lowercase first_last.html
    if file.endswith(".html"):
        parts = file.split("-")
        if len(parts) >= 3:
            name = parts[1].lower()
            
            if name.count("_") != 1:
                continue
            prev_path = end_path / f"{name}.html"

            if prev_path.exists():
                continue
            
      
            base_file = begin_path + "/" + file
       
            shutil.copy(base_file, prev_path)
            
        # move file to new path
                    
            
            
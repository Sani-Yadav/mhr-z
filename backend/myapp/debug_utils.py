
import os
from django.conf import settings
from django.http import JsonResponse

def debug_static_files(request):
    static_root = settings.STATIC_ROOT
    files_list = []
    if os.path.exists(static_root):
        for root, dirs, files in os.walk(static_root):
             for file in files:
                # Get relative path
                rel_path = os.path.relpath(os.path.join(root, file), static_root)
                files_list.append(rel_path)
    else:
        files_list = ["STATIC_ROOT does not exist: " + str(static_root)]
    
    return JsonResponse({
        "status": "Debug Info",
        "static_root": str(static_root),
        "files_count": len(files_list),
        "files_sample": files_list[:100]  # Show first 100
    })

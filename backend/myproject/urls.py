"""
URL configuration for myproject project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path, include, re_path
from myapp.views import hello_api, FrontendAppView
from myapp.debug_utils import debug_static_files
from django.conf import settings
from django.conf.urls.static import static
import os

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path('api/', include('myapp.urls')), # All myapp APIs under /api/
    path('debug-static/', debug_static_files),
    path('', FrontendAppView.as_view()),  # Base route
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Failsafe for static/media files (only if not handled by WhiteNoise middleware)
from django.views.static import serve
frontend_dist = os.path.join(settings.BASE_DIR.parent, 'frontend', 'hr-consultancy-react', 'dist')

# Serve uploaded media when DEBUG is False (common in local/prod runs in this repo).
# In production, prefer serving media via a real web server or object storage/CDN.
if not settings.DEBUG:
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
    ]
urlpatterns += [
    re_path(
        r'^assets/(?P<path>.*)$',
        serve,
        {'document_root': os.path.join(frontend_dist, 'assets')}
    ),
    re_path(
        r'^img/(?P<path>.*)$',
        serve,
        {'document_root': os.path.join(frontend_dist, 'img')}
    ),
    re_path(
        r'^static/assets/(?P<path>.*)$',
        serve,
        {'document_root': os.path.join(frontend_dist, 'assets')}
    ),
    re_path(
        r'^static/img/(?P<path>.*)$',
        serve,
        {'document_root': os.path.join(frontend_dist, 'img')}
    ),
    re_path(r'^static/(?P<path>.*)$', serve, {'document_root': settings.STATIC_ROOT}),
]

# Frontend catch-all - simplified to avoid blocking assets
urlpatterns += [
    re_path(r'^(?!assets/|img/|static/|media/|api/|django-admin/|debug-static/|robots\.txt$|sitemap\.xml$|vite\.svg$).*$',
            FrontendAppView.as_view()),
]

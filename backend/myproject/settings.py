import os
import dj_database_url
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    "SECRET_KEY",
    "django-insecure-local-development-only-change-before-deploying",
)
# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.environ.get('DEBUG', 'False') == 'True'

ALLOWED_HOSTS = ['*'] # Allow all hosts

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    'myapp',
    
    # Third-party apps for API development
    'rest_framework',
    'corsheaders',
]

AUTH_USER_MODEL = 'myapp.CustomUser'

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",  # Must be at the top
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware", # For static files
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "myproject.urls"

#  Static files - React build
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Ensure STATIC_ROOT exists to prevent WhiteNoise startup errors
if not os.path.exists(STATIC_ROOT):
    os.makedirs(STATIC_ROOT)

# Templates - React index.html
# BASE_DIR = backend folder, BASE_DIR.parent = project root (hamesha sahi)
FRONTEND_DIST = str(BASE_DIR.parent / 'frontend' / 'hr-consultancy-react' / 'dist')

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [
            FRONTEND_DIST,
        ],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "myproject.wsgi.application"

# Database
# Use SQLite locally, but PostgreSQL on Render if DATABASE_URL is available
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

database_url = os.environ.get("DATABASE_URL")
if database_url:
    DATABASES["default"] = dj_database_url.config(default=database_url, conn_max_age=600)

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",},
]

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True



# React ke compiled assets include karo takay collectstatic inhe copy kare
_static_dirs = []
if os.path.exists(os.path.join(FRONTEND_DIST, 'assets')):
    _static_dirs.append(("assets", os.path.join(FRONTEND_DIST, 'assets')))
if os.path.exists(os.path.join(FRONTEND_DIST, 'img')):
    _static_dirs.append(("img", os.path.join(FRONTEND_DIST, 'img')))
STATICFILES_DIRS = _static_dirs

# WhiteNoise root-level files serve karega (index.html)
WHITENOISE_ROOT = FRONTEND_DIST if os.path.exists(FRONTEND_DIST) else None

# Debug: log the paths being used
import logging
logger = logging.getLogger(__name__)
logger.info(f'BASE_DIR: {BASE_DIR}')
logger.info(f'FRONTEND_DIST: {FRONTEND_DIST}')

# Whitenoise compression and caching
STATICFILES_STORAGE = "whitenoise.storage.CompressedStaticFilesStorage"
WHITENOISE_USE_FINDERS = True
WHITENOISE_MANIFEST_STRICT = False

#  Default primary key
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# REST Framework Configuration
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
}

# JWT lifetimes tuned for admin usage to reduce frequent token-expiry interruptions.
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS Configuration - Allow React frontend to access Django APIs
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",  # React dev server
    "http://127.0.0.1:5173",
    "https://mhc-hrm-system.onrender.com",  # Render production
]

CORS_ALLOW_ALL_ORIGINS = True  # Allow all for production safety

CSRF_TRUSTED_ORIGINS = [
    "https://mhc-hrm-system.onrender.com",
]

# Media files (Employee photos, documents)
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')

# Email Configuration
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD')
DEFAULT_FROM_EMAIL = EMAIL_HOST_USER
REGISTRATION_ADMIN_EMAIL = os.environ.get('REGISTRATION_ADMIN_EMAIL', EMAIL_HOST_USER)

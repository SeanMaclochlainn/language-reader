"""
URL configuration for language_reader project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.1/topics/http/urls/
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

from allauth.headless.account.views import LoginView
from allauth.headless.constants import Client
from django.contrib import admin
from django.http import HttpResponse, HttpResponseNotFound
from django.urls import include, path, re_path
from django.views.generic import RedirectView

from language_reader.site.views import favicon_view, spa_view

urlpatterns = [
    path("admin", RedirectView.as_view(pattern_name="admin:index")),
    path("admin/login/", lambda request: HttpResponseNotFound()),
    path("admin/", admin.site.urls),
    path(
        "api/_allauth/browser/v1/auth/login",
        LoginView.as_api_view(client=Client.BROWSER),
        name="study_login",
    ),
    path("api/_allauth/", include("allauth.headless.urls")),
    path("api/accounts/", include("allauth.urls")),
    path("api/", include("language_reader.core.urls")),
    path("favicon.svg", favicon_view, name="favicon"),
    path(
        "robots.txt",
        lambda request: HttpResponse("User-agent: *\nDisallow:\n", content_type="text/plain"),
    ),
    re_path(r"^.*$", spa_view, name="spa"),
]

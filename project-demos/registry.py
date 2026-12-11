"""Standalone review of the original People Registry Django views and models."""
import os
import sys
from pathlib import Path
from django.apps import AppConfig
from django.conf import settings

class RegistryOnly(AppConfig):
    name = "kobo.apps.person_registry"

def main():
    root,port=sys.argv[1:3]
    sys.path.insert(0,root)
    settings.configure(SECRET_KEY=os.environ["FIELDOPS_SECRET"],DEBUG=False,ALLOWED_HOSTS=["127.0.0.1","localhost"],
        INSTALLED_APPS=["django.contrib.auth","django.contrib.contenttypes","django.contrib.sessions",__name__+".RegistryOnly"],
        DATABASES={"default":{"ENGINE":"django.db.backends.sqlite3","NAME":os.environ["FIELDOPS_DATABASE"]}},
        SESSION_COOKIE_NAME="registry_demo_session",MIDDLEWARE=["django.contrib.sessions.middleware.SessionMiddleware","django.contrib.auth.middleware.AuthenticationMiddleware"],
        ROOT_URLCONF=__name__,USE_TZ=True,DEFAULT_AUTO_FIELD="django.db.models.AutoField")
    import django
    django.setup()
    from django.core.management import call_command
    from django.contrib.auth import login,get_user_model
    from django.http import HttpResponseRedirect,HttpResponse
    from django.urls import path,re_path
    from kobo.apps.person_registry.models import Person
    from kobo.apps.person_registry import views
    call_command("migrate",interactive=False,verbosity=0)
    operator,_=get_user_model().objects.get_or_create(username="local_demo",defaults={"is_superuser":True,"is_staff":True})
    for i in range(1,4):
        Person.objects.get_or_create(person_code=f"DEMO-{i:03}",defaults={"full_name":f"Demo Resident {i}","village":"Sample Village","created_by":operator})
    prefix="api/v2/person-registry/"
    def enter(request):
        login(request,operator,backend="django.contrib.auth.backends.ModelBackend")
        return HttpResponseRedirect("/"+prefix+"ui/")
    def unavailable(request,**kwargs):
        return HttpResponse('This feature requires the full Kobo installation. <a href="/">Return to the local People Registry</a>.',status=503)
    global urlpatterns
    urlpatterns=[path("",enter),path(prefix+"ui/",views.registry_ui),path(prefix+"people/",views.people_list),
      path(prefix+"people/<str:person_code>/profile/",views.person_profile_final_ui),path(prefix+"people/<str:person_code>/timeline/",views.person_timeline),
      path(prefix+"exports/people.csv",views.people_export_csv),re_path(".*",unavailable)]
    call_command("runserver","127.0.0.1:"+port,use_reloader=False,skip_checks=True)
if __name__=="__main__":main()

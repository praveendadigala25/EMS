import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from employees.models import Department

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds an initial Admin user and default departments if they do not exist."

    def handle(self, *args, **options):
        for dept_name in ["Engineering", "Human Resources", "Operations", "Finance"]:
            Department.objects.get_or_create(name=dept_name)

        username = os.environ.get("ADMIN_USERNAME", "admin")
        email = os.environ.get("ADMIN_EMAIL", "admin@company.com")
        password = os.environ.get("ADMIN_PASSWORD", "Admin@123")

        if not User.objects.filter(username=username).exists():
            User.objects.create_superuser(
                username=username,
                email=email,
                password=password,
                role="ADMIN",
                first_name="System",
                last_name="Admin",
                job_title="Administrator",
            )
            self.stdout.write(self.style.SUCCESS(f"Created initial admin user: {username}"))
        else:
            self.stdout.write(self.style.WARNING(f"Admin user '{username}' already exists."))

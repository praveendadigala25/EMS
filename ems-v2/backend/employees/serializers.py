from django.contrib.auth import get_user_model
from rest_framework import exceptions, serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Department

User = get_user_model()


class DepartmentSerializer(serializers.ModelSerializer):
    employee_count = serializers.IntegerField(source="employees.count", read_only=True)

    class Meta:
        model = Department
        fields = ["id", "name", "description", "employee_count", "created_at"]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    role = serializers.ChoiceField(
        choices=User.Role.choices,
        required=False,
        allow_blank=True,
        write_only=True,
    )

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        token["role"] = user.role
        return token

    def validate(self, attrs):
        selected_role = attrs.pop("role", "") or ""
        data = super().validate(attrs)

        if selected_role and self.user.role != selected_role:
            role_labels = dict(User.Role.choices)
            actual = role_labels.get(self.user.role, self.user.role)
            chosen = role_labels.get(selected_role, selected_role)
            raise exceptions.PermissionDenied(
                detail=(
                    f"This account is registered as {actual}, not {chosen}. "
                    f"Please select the {actual} role and sign in again."
                ),
                code="role_mismatch",
            )

        data["user"] = {
            "id": self.user.id,
            "username": self.user.username,
            "email": self.user.email,
            "first_name": self.user.first_name,
            "last_name": self.user.last_name,
            "role": self.user.role,
            "job_title": self.user.job_title,
            "phone": self.user.phone,
            "salary": str(self.user.salary) if self.user.salary is not None else None,
            "hire_date": str(self.user.hire_date) if self.user.hire_date else None,
            "is_active": self.user.is_active,
            "department": self.user.department_id,
            "department_name": self.user.department.name if self.user.department else None,
        }
        return data


class EmployeeSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "password",
            "first_name",
            "last_name",
            "role",
            "department",
            "department_name",
            "job_title",
            "phone",
            "salary",
            "hire_date",
            "is_active",
        ]

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = User(**validated_data)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        request = self.context.get("request")

        # Prevent non-admins from escalating roles, changing status, or editing compensation/hire date
        if request and request.user.role != "ADMIN":
            validated_data.pop("role", None)
            validated_data.pop("is_active", None)
            validated_data.pop("salary", None)
            validated_data.pop("hire_date", None)
            if request.user.role == "EMPLOYEE":
                allowed_self_fields = {"first_name", "last_name", "email", "phone"}
                validated_data = {
                    k: v for k, v in validated_data.items() if k in allowed_self_fields
                }

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance

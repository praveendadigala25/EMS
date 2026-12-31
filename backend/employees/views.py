from django.contrib.auth import get_user_model
from rest_framework import viewsets, generics, permissions
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import Department
from .permissions import IsAdminRole, IsAdminOrManager, EmployeeObjectPermission
from .serializers import (
    CustomTokenObtainPairSerializer,
    DepartmentSerializer,
    EmployeeSerializer,
)

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.IsAuthenticated()]
        return [IsAdminRole()]


class EmployeeViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ("ADMIN", "MANAGER"):
            return User.objects.select_related("department").all().order_by("id")
        return User.objects.select_related("department").filter(id=user.id)

    def get_permissions(self):
        if self.action in ("create", "destroy"):
            return [IsAdminRole()]
        if self.action == "list":
            return [IsAdminOrManager()]
        return [permissions.IsAuthenticated(), EmployeeObjectPermission()]

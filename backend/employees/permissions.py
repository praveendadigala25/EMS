from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """Allows access only to users with the ADMIN role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "ADMIN"
        )


class IsAdminOrManager(permissions.BasePermission):
    """Allows access to ADMIN and MANAGER users."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("ADMIN", "MANAGER")
        )


class EmployeeObjectPermission(permissions.BasePermission):
    """
    RBAC rules for employee records:
    - ADMIN: full access to all employees
    - MANAGER: can view all employees and update non-ADMIN employees
    - EMPLOYEE: can only view/update their own record
    """

    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.role == "ADMIN":
            return True
        if user.role == "MANAGER":
            if request.method in permissions.SAFE_METHODS:
                return True
            if request.method in ("PUT", "PATCH"):
                return obj.role != "ADMIN"
            return False
        if user.role == "EMPLOYEE":
            return obj.id == user.id and request.method in ("GET", "PATCH", "PUT")
        return False

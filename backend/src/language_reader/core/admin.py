from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from language_reader.core.models import Explanation, LRUser


@admin.register(LRUser)
class LRUserAdmin(UserAdmin):
    list_display = ("id", *UserAdmin.list_display, "date_joined")  # type: ignore[misc]
    readonly_fields = ("id",)
    fieldsets = ((None, {"fields": ("id",)}), *UserAdmin.fieldsets)  # type: ignore[misc]


@admin.register(Explanation)
class ExplanationAdmin(admin.ModelAdmin):
    list_display = ("uuid", "status", "document", "document_owner")
    list_filter = ("status", "document")
    list_select_related = ("document__created_by",)

    @admin.display(description="Document owner")
    def document_owner(self, obj: Explanation) -> str:
        return obj.document.created_by.email

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from language_reader.core.models import Document, Explanation, LRUser


@admin.register(LRUser)
class LRUserAdmin(UserAdmin):
    list_display = ("id", *UserAdmin.list_display, "date_joined")  # type: ignore[misc]
    readonly_fields = ("id",)
    fieldsets = ((None, {"fields": ("id",)}), *UserAdmin.fieldsets)  # type: ignore[misc]


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    ordering = ("-created_at",)
    list_display = ("title", "created_by_email", "created_at")
    list_select_related = ("created_by",)
    readonly_fields = ("title", "created_by", "created_at", "uuid", "content")

    @admin.display(description="Created by")
    def created_by_email(self, obj: Document) -> str:
        return obj.created_by.email or obj.created_by.username


@admin.register(Explanation)
class ExplanationAdmin(admin.ModelAdmin):
    ordering = ("-created_at",)
    list_display = ("uuid", "status", "document", "document_owner", "created_at")
    list_filter = ("status", "document")
    list_select_related = ("document__created_by",)

    @admin.display(description="Document owner")
    def document_owner(self, obj: Explanation) -> str:
        return obj.document.created_by.email

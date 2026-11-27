from argparse import ArgumentParser
from secrets import randbelow
from uuid import uuid4

from django import forms
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from language_reader.core.models import LRUser, create_sample_document


class CreateUserForm(forms.Form):
    email = forms.EmailField(max_length=254)


class Command(BaseCommand):
    help = "Create a regular user with the given email and a generated password."

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument("email")

    def handle(self, *args: object, email: str, **options: object) -> None:
        form = CreateUserForm({"email": email})
        if not form.is_valid():
            raise CommandError("Enter a valid email address.")

        email = form.cleaned_data["email"]
        if LRUser.objects.filter(email__iexact=email).exists():
            raise CommandError(f"An account for {email} already exists.")

        password = f"{randbelow(1_000_000):06d}"
        with transaction.atomic():
            create_sample_document(
                LRUser.objects.create_user(username=str(uuid4()), email=email, password=password)
            )
        self.stdout.write(f"Email: {email}\nPassword: {password}")

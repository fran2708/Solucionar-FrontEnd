"""Crea o actualiza el usuario admin de los tests E2E en la base de test.

Lo ejecuta e2e/global-setup.ts con el venv del backend (cwd y PYTHONPATH = carpeta del backend).
No hay endpoint para otorgar el grupo ADMIN, por eso se hace directo en la base.
"""
import os
import sys

from sqlmodel import Session, select

import main  # noqa: F401  registra todos los modelos (las relaciones se resuelven por nombre)
from core.enums import Role
from core.security import hash_password
from database import engine
from schema.groups import Group
from schema.users import User

email = os.environ["E2E_ADMIN_EMAIL"]
password = os.environ["E2E_ADMIN_PASSWORD"]

with Session(engine) as session:
    admin_group = session.exec(select(Group).where(Group.name == Role.ADMIN.value)).first()
    if not admin_group:
        sys.exit("No existe el grupo ADMIN en la base de test: ¿corrió la migración g1_add_security_model?")

    user = session.exec(select(User).where(User.email == email)).first()
    if not user:
        user = User(full_name="Admin E2E", email=email, password_hash="")
    user.password_hash = hash_password(password)
    user.role = Role.ADMIN
    user.is_active = True
    if admin_group not in user.groups:
        user.groups.append(admin_group)
    session.add(user)
    session.commit()

print(f"[e2e] admin listo: {email}")

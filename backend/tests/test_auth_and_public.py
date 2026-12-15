import uuid


def test_health_and_public_stats(client):
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["database"] == "connected"

    stats = client.get("/api/v1/public/stats")
    assert stats.status_code == 200
    data = stats.json()
    assert data["statistics"]["career_paths"] >= 8
    assert data["statistics"]["listed_colleges"] >= 4
    assert len(data["featured_careers"]) == 8


def test_student_and_admin_login_and_role_separation(client):
    # Student login succeeds
    r_student = client.post(
        "/api/v1/auth/login",
        json={
            "email": "student@careernavigator.edu",
            "password": "Student@12345",
            "expected_role": "student",
        },
    )
    assert r_student.status_code == 200
    token = r_student.json()["access_token"]

    # Student cannot log into admin portal
    r_mismatch = client.post(
        "/api/v1/auth/login",
        json={
            "email": "student@careernavigator.edu",
            "password": "Student@12345",
            "expected_role": "admin",
        },
    )
    assert r_mismatch.status_code == 403

    # /auth/me returns user
    r_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r_me.status_code == 200
    assert r_me.json()["email"] == "student@careernavigator.edu"

    # Admin login succeeds
    r_admin = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@careernavigator.edu",
            "password": "Admin@12345",
            "expected_role": "admin",
        },
    )
    assert r_admin.status_code == 200
    assert r_admin.json()["user"]["role"] == "admin"


def test_registration_duplicate_prevention_and_password_reset(client):
    unique_email = f"test_{uuid.uuid4().hex[:8]}@student.edu"
    payload = {
        "full_name": "Test Student",
        "email": unique_email,
        "password": "Password123",
        "confirm_password": "Password123",
        "phone": "9999999999",
        "college_name": "Test Engineering College",
        "degree": "B.Tech",
        "department": "CSE",
        "graduation_year": 2027,
    }
    r_reg = client.post("/api/v1/auth/register", json=payload)
    assert r_reg.status_code == 201
    assert r_reg.json()["user"]["email"] == unique_email

    # Duplicate email prevented
    r_dup = client.post("/api/v1/auth/register", json=payload)
    assert r_dup.status_code == 409

    # Forgot & Reset password flow
    r_forgot = client.post("/api/v1/auth/forgot-password", json={"email": unique_email})
    assert r_forgot.status_code == 200
    dev_token = r_forgot.json().get("dev_reset_token")
    assert dev_token

    r_reset = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": dev_token,
            "new_password": "NewPassword123",
            "confirm_password": "NewPassword123",
        },
    )
    assert r_reset.status_code == 200

    # Login with new password succeeds
    r_login = client.post(
        "/api/v1/auth/login",
        json={"email": unique_email, "password": "NewPassword123"},
    )
    assert r_login.status_code == 200

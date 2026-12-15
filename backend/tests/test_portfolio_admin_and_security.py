import uuid


def _login(client, email, password):
    r = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_portfolio_privacy_and_publish_flow(client):
    headers = _login(client, "student@careernavigator.edu", "Student@12345")

    me_res = client.get("/api/v1/portfolios/me", headers=headers)
    assert me_res.status_code == 200
    data = me_res.json()

    if data["exists"]:
        pid = data["portfolio"]["id"]
        slug = data["portfolio"]["slug"]
        client.put(
            f"/api/v1/portfolios/{pid}",
            json={
                "slug": slug,
                "template_name": "Modern Developer",
                "theme_color": "#7027C8",
                "hero_title": data["portfolio"]["hero_title"],
                "hero_subtitle": "CS Student",
                "about_me": "Demo bio",
                "visibility_settings": {"show_email": False, "show_skills": True},
                "content": data["portfolio"]["content"],
            },
            headers=headers,
        )
    else:
        draft = data["draft"]
        slug = f"aarav-{uuid.uuid4().hex[:6]}"
        cr = client.post(
            "/api/v1/portfolios",
            json={
                "slug": slug,
                "template_name": "Modern Developer",
                "theme_color": "#7027C8",
                "hero_title": draft["hero_title"],
                "hero_subtitle": draft["hero_subtitle"],
                "about_me": draft["about_me"],
                "visibility_settings": {"show_email": False, "show_skills": True},
                "content": draft["content"],
            },
            headers=headers,
        )
        assert cr.status_code == 201
        pid = cr.json()["id"]

    # Unpublished portfolio is 404 publicly
    client.post(f"/api/v1/portfolios/{pid}/publish", json={"is_published": False}, headers=headers)
    priv_res = client.get(f"/api/v1/portfolios/public/{slug}")
    assert priv_res.status_code == 404

    # Published portfolio hides email when show_email=False
    pub_toggle = client.post(
        f"/api/v1/portfolios/{pid}/publish", json={"is_published": True}, headers=headers
    )
    assert pub_toggle.status_code == 200
    pub_res = client.get(f"/api/v1/portfolios/public/{slug}")
    assert pub_res.status_code == 200
    assert "email" not in pub_res.json()["contact"]


def test_admin_authorization_and_crud_and_student_employability(client):
    student_headers = _login(client, "student@careernavigator.edu", "Student@12345")
    admin_headers = _login(client, "admin@careernavigator.edu", "Admin@12345")

    # Student blocked from admin endpoints
    blocked = client.get("/api/v1/admin/dashboard", headers=student_headers)
    assert blocked.status_code == 403

    # Admin dashboard works with real DB metrics
    adm_dash = client.get("/api/v1/admin/dashboard", headers=admin_headers)
    assert adm_dash.status_code == 200
    assert adm_dash.json()["metrics"]["total_registered_students"] >= 1

    # Admin CRUD skill create & delete
    sk_name = f"PytestSkill_{uuid.uuid4().hex[:6]}"
    sk_create = client.post(
        "/api/v1/admin/skills",
        json={"name": sk_name, "category": "Testing", "skill_type": "technical"},
        headers=admin_headers,
    )
    assert sk_create.status_code == 201
    sk_id = sk_create.json()["id"]
    sk_del = client.delete(f"/api/v1/admin/skills/{sk_id}", headers=admin_headers)
    assert sk_del.status_code == 200

    # Student Dashboard, Readiness, AI Assistant & Practice Quiz
    dash = client.get("/api/v1/students/dashboard", headers=student_headers)
    assert dash.status_code == 200

    readiness = client.get("/api/v1/students/readiness", headers=student_headers)
    assert readiness.status_code == 200
    assert 0 <= readiness.json()["overall_readiness_score"] <= 100

    chat = client.post(
        "/api/v1/assistant/chat",
        json={"message": "What skills should I learn for my roadmap?", "history": []},
        headers=student_headers,
    )
    assert chat.status_code == 200
    assert chat.json()["reply"]

    q_res = client.get("/api/v1/practice/questions", params={"category": "Python"})
    assert q_res.status_code == 200
    questions = q_res.json()["items"]
    assert len(questions) >= 1
    sub_res = client.post(
        "/api/v1/practice/submit",
        json={
            "category": "Python",
            "difficulty": "all",
            "duration_seconds": 25,
            "answers": [{"question_id": questions[0]["id"], "selected_option_index": 1}],
        },
        headers=student_headers,
    )
    assert sub_res.status_code == 200
    assert "score_percentage" in sub_res.json()

def _student_headers(client):
    r = client.post(
        "/api/v1/auth/login",
        json={"email": "student@careernavigator.edu", "password": "Student@12345"},
    )
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_assessment_submission_recommendations_and_simulation(client):
    headers = _student_headers(client)

    list_res = client.get("/api/v1/assessments")
    assert list_res.status_code == 200
    assessment_id = list_res.json()[0]["id"]

    detail_res = client.get(f"/api/v1/assessments/{assessment_id}")
    assert detail_res.status_code == 200
    questions = detail_res.json()["questions"]
    assert len(questions) >= 8

    # Missing required response should return 422
    bad_submit = client.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        json={"responses": [{"question_id": questions[0]["id"], "selected_option_ids": []}]},
        headers=headers,
    )
    assert bad_submit.status_code == 422

    # Valid full submission
    responses = []
    for q in questions:
        if q["question_type"] == "rating":
            responses.append({"question_id": q["id"], "rating_value": 5})
        else:
            responses.append(
                {"question_id": q["id"], "selected_option_ids": [q["options"][0]["id"]]}
            )

    submit_res = client.post(
        f"/api/v1/assessments/{assessment_id}/submit",
        json={"responses": responses},
        headers=headers,
    )
    assert submit_res.status_code == 200
    body = submit_res.json()
    assert 0 <= body["result"]["overall_score"] <= 100
    assert len(body["recommendations"]) >= 8
    top = body["recommendations"][0]
    assert 0 <= top["suitability_score"] <= 100

    # History recorded
    hist_res = client.get("/api/v1/assessments/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()) >= 1

    # Career compare & What-If simulator
    c_ids = [body["recommendations"][0]["career_id"], body["recommendations"][1]["career_id"]]
    cmp_res = client.post("/api/v1/careers/compare", json={"career_ids": c_ids})
    assert cmp_res.status_code == 200
    assert len(cmp_res.json()["careers"]) == 2

    sim_res = client.post("/api/v1/careers/simulate", json={"career_ids": c_ids}, headers=headers)
    assert sim_res.status_code == 200
    assert len(sim_res.json()["simulations"]) == 2


def test_college_explorer_and_roadmap_progress(client):
    headers = _student_headers(client)

    col_res = client.get("/api/v1/colleges")
    assert col_res.status_code == 200
    colleges = col_res.json()["items"]
    assert len(colleges) >= 4

    cmp_res = client.post(
        "/api/v1/colleges/compare",
        json={"college_ids": [colleges[0]["id"], colleges[1]["id"]]},
    )
    assert cmp_res.status_code == 200
    assert len(cmp_res.json()["colleges"]) == 2

    # Personalized roadmap & task toggle persistence
    careers_res = client.get("/api/v1/careers")
    career_id = careers_res.json()["items"][0]["id"]

    rm_create = client.post("/api/v1/roadmaps", json={"career_id": career_id}, headers=headers)
    assert rm_create.status_code == 201
    rm = rm_create.json()
    first_task = rm["tasks"][0]

    toggle = client.patch(
        f"/api/v1/roadmaps/tasks/{first_task['id']}/complete",
        json={"is_completed": True},
        headers=headers,
    )
    assert toggle.status_code == 200
    assert toggle.json()["completed_tasks"] >= 1

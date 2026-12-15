from io import BytesIO


def _student_headers(client):
    r = client.post(
        "/api/v1/auth/login",
        json={"email": "student@careernavigator.edu", "password": "Student@12345"},
    )
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_resume_ai_polish_pdf_export_and_ats_and_job_match(client):
    headers = _student_headers(client)

    # 1. Create resume
    create_res = client.post(
        "/api/v1/resumes",
        json={
            "title": "Pytest Software Resume",
            "target_role": "Full Stack Developer",
            "template_name": "Modern Professional",
        },
        headers=headers,
    )
    assert create_res.status_code == 201
    resume = create_res.json()
    resume_id = resume["id"]

    # Add factual project before polishing
    updated_content = dict(resume["content"])
    updated_content["projects"] = [
        {
            "name": "Campus Tracker",
            "description": "Built a REST API and React frontend for student events.",
            "technologies": ["Python", "FastAPI", "React", "PostgreSQL"],
            "responsibilities": ["worked on authentication and PostgreSQL models"],
            "achievements": "Reduced manual event signup overhead",
        }
    ]
    upd_res = client.put(
        f"/api/v1/resumes/{resume_id}",
        json={"content": updated_content},
        headers=headers,
    )
    assert upd_res.status_code == 200

    # 2. AI Polish (uses rule-based fallback cleanly)
    gen_res = client.post(f"/api/v1/resumes/{resume_id}/generate", headers=headers)
    assert gen_res.status_code == 200
    gen_body = gen_res.json()
    assert gen_body["resume"]["summary_text"]
    assert gen_body["resume"]["content"]["projects"][0]["responsibilities"][0].startswith("Developed")

    # 3. Download PDF
    pdf_res = client.get(f"/api/v1/resumes/{resume_id}/download", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content[:4] == b"%PDF"

    # 4. ATS analysis on generated PDF upload!
    ats_res = client.post(
        "/api/v1/ats/analyze",
        files={"file": ("resume.pdf", BytesIO(pdf_res.content), "application/pdf")},
        data={
            "target_role": "Full Stack Developer",
            "job_description": "Looking for Python, FastAPI, React, SQL, and PostgreSQL experience.",
        },
        headers=headers,
    )
    assert ats_res.status_code == 200
    ats_data = ats_res.json()
    assert 0 <= ats_data["compatibility_score"] <= 100
    assert "Python" in ats_data["matched_keywords"] or "React" in ats_data["matched_keywords"]

    # Delete ATS analysis & uploaded file
    del_ats = client.delete(f"/api/v1/ats/{ats_data['id']}", headers=headers)
    assert del_ats.status_code == 200

    # 5. Job Description Matching & Tailored Resume
    jm_res = client.post(
        "/api/v1/job-matches/analyze",
        json={
            "title": "Junior Full Stack Engineer",
            "company": "DemoCorp",
            "job_description": "Requirements: Bachelor's degree in Computer Science. Skills: Python, FastAPI, React, PostgreSQL, Docker, Kubernetes.",
            "resume_id": resume_id,
        },
        headers=headers,
    )
    assert jm_res.status_code == 200
    jm_data = jm_res.json()
    assert 0 <= jm_data["overall_match_score"] <= 100

    tailor_res = client.post(
        f"/api/v1/job-matches/{jm_data['id']}/tailor-resume",
        headers=headers,
    )
    assert tailor_res.status_code == 200
    tailored_id = tailor_res.json()["new_resume_id"]

    # Clean up created resumes
    client.delete(f"/api/v1/resumes/{tailored_id}", headers=headers)
    client.delete(f"/api/v1/resumes/{resume_id}", headers=headers)

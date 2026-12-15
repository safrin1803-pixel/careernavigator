from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    Assessment,
    AssessmentOption,
    AssessmentQuestion,
    Career,
    CareerSkill,
    College,
    CollegeFee,
    Department,
    EducationDetail,
    JobOpportunity,
    LearningRoadmap,
    PlatformContent,
    QuizQuestion,
    RoadmapTask,
    Skill,
    StudentProfile,
    StudentSkill,
    User,
)
from app.services.seed_data import (
    ASSESSMENT_QUESTIONS_DATA,
    CAREERS_DATA,
    COLLEGES_DATA,
    JOBS_DATA,
    QUIZ_QUESTIONS_DATA,
    SKILLS_DATA,
)


def _build_roadmap_tasks_for_career(career_title: str, skill_names: list[str]) -> list[dict]:
    core_1 = skill_names[0] if len(skill_names) > 0 else "Core Fundamentals"
    core_2 = skill_names[1] if len(skill_names) > 1 else "Applied Tooling"
    core_3 = skill_names[2] if len(skill_names) > 2 else "System Design"
    core_4 = skill_names[3] if len(skill_names) > 3 else "Testing & Deployment"

    return [
        {
            "level": "Beginner",
            "title": f"Foundations of {core_1} & Core Concepts",
            "description": f"Establish solid fundamentals in {core_1} and core principles required for {career_title}.",
            "skills_to_learn": [core_1, "Problem Solving"],
            "topics": ["Core syntax & mental models", "Environment setup", "Version control basics"],
            "learning_resources": [
                {"title": f"{core_1} Official Guide", "url": "https://developer.mozilla.org/", "type": "Docs"}
            ],
            "suggested_projects": [f"Mini CLI or Starter Project using {core_1}"],
            "certifications": [],
            "practice_activities": ["Complete 10 beginner exercises", "Document learnings in README"],
            "estimated_hours": 16,
            "order_index": 1,
        },
        {
            "level": "Intermediate",
            "title": f"Building Practical Workflows with {core_2}",
            "description": f"Combine {core_1} and {core_2} to build structured, reusable modules.",
            "skills_to_learn": [core_2, core_1],
            "topics": ["Modular architecture", "Data handling & validation", "Debugging workflows"],
            "learning_resources": [
                {"title": f"Applied {career_title} Patterns", "url": "https://roadmap.sh/", "type": "Guide"}
            ],
            "suggested_projects": [f"Interactive {career_title} Portfolio Module"],
            "certifications": ["Foundational Domain Certificate (External Assessment Required)"],
            "practice_activities": ["Build 2 guided mini-projects", "Write unit tests for core functions"],
            "estimated_hours": 24,
            "order_index": 2,
        },
        {
            "level": "Advanced",
            "title": f"Production Engineering with {core_3} & {core_4}",
            "description": f"Master {core_3}, performance, security, and real-world integration with {core_4}.",
            "skills_to_learn": [core_3, core_4],
            "topics": ["Scalability & edge cases", "Security best practices", "Automated testing"],
            "learning_resources": [
                {"title": "System Architecture & Best Practices", "url": "https://roadmap.sh/", "type": "Reference"}
            ],
            "suggested_projects": [f"End-to-End Capstone {career_title} Application"],
            "certifications": ["Role-Specific Associate Certification (Recommended Study)"],
            "practice_activities": ["Perform code & architecture review", "Benchmark and optimize bottlenecks"],
            "estimated_hours": 32,
            "order_index": 3,
        },
        {
            "level": "Job Ready",
            "title": f"Portfolio Polish, ATS Resume & Interview Prep for {career_title}",
            "description": "Translate your verified projects into an ATS-aligned resume, public portfolio, and interview readiness.",
            "skills_to_learn": ["Communication", "Problem Solving"],
            "topics": ["Case study storytelling", "Technical & behavioral mock interviews", "ATS keyword alignment"],
            "learning_resources": [
                {"title": "CareerNavigator Resume & ATS Tools", "url": "/resume-builder", "type": "Platform Tool"}
            ],
            "suggested_projects": ["Publish live portfolio with 2 documented capstone projects"],
            "certifications": [],
            "practice_activities": ["Complete 2 timed skill practice quizzes", "Run ATS check against target job description"],
            "estimated_hours": 14,
            "order_index": 4,
        },
    ]


def seed_database(db: Session) -> None:
    """Idempotently seed initial demonstration and reference data into PostgreSQL."""
    # 1. Seed Users (Admin + Demo Student)
    admin_user = db.query(User).filter(User.email == "admin@careernavigator.edu").first()
    if not admin_user:
        admin_user = User(
            full_name="Platform Administrator",
            email="admin@careernavigator.edu",
            password_hash=hash_password("Admin@12345"),
            role="admin",
            is_active=True,
        )
        db.add(admin_user)

    demo_student = db.query(User).filter(User.email == "student@careernavigator.edu").first()
    if not demo_student:
        demo_student = User(
            full_name="Aarav Sharma",
            email="student@careernavigator.edu",
            password_hash=hash_password("Student@12345"),
            role="student",
            is_active=True,
        )
        db.add(demo_student)
        db.flush()
        db.add(
            StudentProfile(
                user_id=demo_student.id,
                phone="+91-9876543210",
                location="Bengaluru, India",
                college_name="National Institute of Technology Demonstration Campus",
                degree="B.Tech",
                department="Computer Science & Engineering",
                graduation_year=2026,
                headline="Aspiring Full Stack & AI Engineer",
                bio="Final-year Computer Science student passionate about building scalable web platforms and practical data-driven tools.",
                linkedin_url="https://linkedin.com/in/aarav-sharma-demo",
                github_url="https://github.com/aarav-sharma-demo",
                interests=["Software Development", "Artificial Intelligence", "Cloud Computing"],
                languages=["English", "Hindi"],
                profile_completion=75,
            )
        )
        db.add(
            EducationDetail(
                user_id=demo_student.id,
                degree="B.Tech",
                department="Computer Science & Engineering",
                institution="National Institute of Technology Demonstration Campus",
                graduation_year=2026,
                cgpa_or_percentage="8.6 CGPA",
                relevant_coursework="Data Structures, Database Management Systems, Operating Systems, Machine Learning",
            )
        )

    db.flush()

    # 2. Seed Skills
    skill_map: dict[str, Skill] = {s.name: s for s in db.query(Skill).all()}
    for name, category, skill_type, description in SKILLS_DATA:
        if name not in skill_map:
            skill = Skill(
                name=name,
                category=category,
                skill_type=skill_type,
                description=description,
            )
            db.add(skill)
            db.flush()
            skill_map[name] = skill

    # Link starter skills to demo student if none exist
    if demo_student and db.query(StudentSkill).filter(StudentSkill.user_id == demo_student.id).count() == 0:
        for s_name, level, status in [
            ("Python", 4, "completed"),
            ("JavaScript", 4, "completed"),
            ("React", 3, "in_progress"),
            ("SQL", 4, "completed"),
            ("Git & GitHub", 4, "completed"),
        ]:
            if s_name in skill_map:
                db.add(
                    StudentSkill(
                        user_id=demo_student.id,
                        skill_id=skill_map[s_name].id,
                        proficiency_level=level,
                        status=status,
                    )
                )

    # 3. Seed Careers, CareerSkills & Template LearningRoadmaps
    for c_data in CAREERS_DATA:
        career = db.query(Career).filter(Career.slug == c_data["slug"]).first()
        if not career:
            career = Career(
                title=c_data["title"],
                slug=c_data["slug"],
                category=c_data["category"],
                overview=c_data["overview"],
                responsibilities=c_data["responsibilities"],
                required_qualifications=c_data["required_qualifications"],
                soft_skills=c_data["soft_skills"],
                recommended_certifications=c_data["recommended_certifications"],
                learning_resources=c_data["learning_resources"],
                related_roles=c_data["related_roles"],
                trait_profile=c_data["trait_profile"],
                is_featured=c_data["is_featured"],
            )
            db.add(career)
            db.flush()

            skill_names_for_roadmap = []
            for skill_name, weight, is_core in c_data["skills"]:
                if skill_name in skill_map:
                    db.add(
                        CareerSkill(
                            career_id=career.id,
                            skill_id=skill_map[skill_name].id,
                            importance_weight=weight,
                            is_core=is_core,
                        )
                    )
                    skill_names_for_roadmap.append(skill_name)

            roadmap = LearningRoadmap(
                career_id=career.id,
                user_id=None,
                title=f"{career.title} Structured Learning Roadmap",
                description=f"Step-by-step progression from beginner fundamentals to job readiness for {career.title}.",
                estimated_total_weeks=16,
                is_template=True,
            )
            db.add(roadmap)
            db.flush()

            for task_data in _build_roadmap_tasks_for_career(career.title, skill_names_for_roadmap):
                db.add(RoadmapTask(roadmap_id=roadmap.id, **task_data))

    # 4. Seed Smart Career Assessment
    assessment = db.query(Assessment).filter(Assessment.slug == "smart-career-discovery").first()
    if not assessment:
        assessment = Assessment(
            title="CareerNavigator Smart Career Discovery Assessment",
            slug="smart-career-discovery",
            description="Multi-dimensional career guidance assessment spanning aptitude, logical reasoning, technical & non-technical interests, subject preferences, and work style.",
            disclaimer="This assessment provides structured guidance based on your submitted responses and skills. It does not scientifically determine or guarantee future career outcomes.",
            is_active=True,
        )
        db.add(assessment)
        db.flush()

        for q_data in ASSESSMENT_QUESTIONS_DATA:
            q = AssessmentQuestion(
                assessment_id=assessment.id,
                category=q_data["category"],
                question_text=q_data["question_text"],
                question_type=q_data["question_type"],
                order_index=q_data["order_index"],
                weight=q_data["weight"],
                is_required=True,
            )
            db.add(q)
            db.flush()
            for idx, (opt_text, opt_val, trait_weights) in enumerate(q_data["options"], start=1):
                db.add(
                    AssessmentOption(
                        question_id=q.id,
                        option_text=opt_text,
                        option_value=opt_val,
                        order_index=idx,
                        trait_weights=trait_weights,
                    )
                )

    # 5. Seed Demonstration Colleges, Departments & Fees
    for col_data in COLLEGES_DATA:
        college = db.query(College).filter(College.slug == col_data["slug"]).first()
        if not college:
            college = College(
                name=col_data["name"],
                slug=col_data["slug"],
                city=col_data["city"],
                state=col_data["state"],
                website=col_data["website"],
                overview=col_data["overview"],
                eligibility_criteria=col_data["eligibility_criteria"],
                admission_info=col_data["admission_info"],
                placement_info=col_data["placement_info"],
                is_verified=col_data["is_verified"],
                data_label=col_data["data_label"],
            )
            db.add(college)
            db.flush()

            for dept_data in col_data["departments"]:
                dept = Department(
                    college_id=college.id,
                    name=dept_data["name"],
                    degree_type=dept_data["degree_type"],
                    duration_years=dept_data["duration_years"],
                    courses_offered=dept_data["courses_offered"],
                    eligibility=dept_data["eligibility"],
                    intake_capacity=dept_data["intake_capacity"],
                )
                db.add(dept)
                db.flush()
                db.add(
                    CollegeFee(
                        college_id=college.id,
                        department_id=dept.id,
                        program_name=f"{dept_data['degree_type']} - {dept_data['name']}",
                        tuition_fee_annual=dept_data["tuition"],
                        hostel_fee_annual=dept_data["hostel"],
                        other_fees_annual=12000,
                        currency="INR",
                        academic_year="2025-2026",
                        notes="Demonstration fee estimate — verify exact fee structure on official college portal.",
                    )
                )

    # 6. Seed Demonstration Job Opportunities
    if db.query(JobOpportunity).count() == 0:
        for job_data in JOBS_DATA:
            db.add(JobOpportunity(**job_data))

    # 7. Seed Quiz Questions
    if db.query(QuizQuestion).count() == 0:
        for cat, diff, q_text, opts, correct_idx, expl, tag in QUIZ_QUESTIONS_DATA:
            db.add(
                QuizQuestion(
                    category=cat,
                    difficulty=diff,
                    question_text=q_text,
                    options=opts,
                    correct_option_index=correct_idx,
                    explanation=expl,
                    topic_tag=tag,
                    is_active=True,
                )
            )

    # 8. Seed Platform Content (FAQs & About)
    if not db.query(PlatformContent).filter(PlatformContent.key == "faqs").first():
        db.add(
            PlatformContent(
                key="faqs",
                title="Frequently Asked Questions",
                content={
                    "items": [
                        {
                            "question": "How does CareerNavigator recommend career paths?",
                            "answer": "CareerNavigator combines your submitted assessment responses across 8 dimensions with your current skills using transparent, weighted scoring. Recommendations are guidance rather than fixed predictions.",
                        },
                        {
                            "question": "Does the AI Resume Builder invent skills or experience?",
                            "answer": "Never. The resume builder only refines phrasing, grammar, and structure based strictly on facts you provide.",
                        },
                        {
                            "question": "Are the college fees and job listings live verified data?",
                            "answer": "Sample entries are clearly labeled as Demonstration Sample Data/Listings unless verified and updated by a platform administrator.",
                        },
                        {
                            "question": "Is my personal portfolio data kept private?",
                            "answer": "Yes. Portfolios remain private until you explicitly publish them, and you control which sections and contact fields are visible publicly.",
                        },
                    ]
                },
            )
        )

    db.commit()

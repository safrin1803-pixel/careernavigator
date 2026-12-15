# CareerNavigator Database Schema

All tables use UUID primary keys (`UUID(as_uuid=True)`) and timezone-aware `created_at` / `updated_at` audit columns managed via SQLAlchemy 2.x and Alembic migrations (`backend/migrations/`).

## Table Catalog (34 Tables)

1. `users` – Student and admin accounts (`role`, `is_active`, Argon2 `password_hash`)
2. `student_profiles` – Centralized student profile shared across modules (`profile_completion`, `target_career_id`, `interests`, `languages`)
3. `education_details` – Multiple education records per student
4. `skills` – Master skill taxonomy (`technical` / `soft`)
5. `student_skills` – Student-to-skill proficiency ratings (`1-5`) and status (`in_progress` / `completed`)
6. `assessments` – Career discovery assessment definitions
7. `assessment_questions` – Categorized questions (`single_choice`, `multiple_choice`, `multiple_selection`, `rating`)
8. `assessment_options` – Options with JSONB `trait_weights` mapping domains
9. `assessment_results` – Computed category & domain scores per submission
10. `assessment_responses` – Submitted per-question answers linked to `assessment_results`
11. `careers` – Career catalog (overview, responsibilities, qualifications, certifications, resources, `trait_profile`)
12. `career_skills` – Weighted skill requirements per career
13. `career_recommendations` – Stored suitability scores (`0-100`), breakdowns, matching strengths, and missing skills
14. `colleges` – Institutions with `is_verified` and explicit `data_label`
15. `departments` – Academic departments, degree types, courses offered
16. `college_fees` – Annual tuition, hostel, and other fee breakdowns
17. `learning_roadmaps` – Template and personalized per-student roadmaps
18. `roadmap_tasks` – Milestones grouped by `Beginner`, `Intermediate`, `Advanced`, `Job Ready`
19. `student_roadmap_progress` – Per-student task completion tracking
20. `resumes` – Student resumes, selected template, summary, JSONB structured content, completion score
21. `resume_versions` – Snapshot history for manual & AI-polished versions
22. `resume_sections` – Ordered & toggleable resume sections
23. `resume_analyses` – ATS compatibility checks, extracted text, keyword gaps, uploaded file metadata
24. `job_descriptions` – Saved job descriptions with extracted skills/qualifications
25. `job_matches` – Compatibility scores, matched/partial/missing skills, and tailored improvement notes
26. `portfolios` – Public portfolio configuration, slug, theme, and privacy `visibility_settings`
27. `job_opportunities` – Curated/sample jobs and internships with `is_verified` & `data_label`
28. `saved_items` – Student bookmarks (`career`, `college`, `job`)
29. `quiz_questions` – Admin-managed skill practice question bank
30. `quiz_attempts` – Graded timed quiz attempts with identified `weak_topics`
31. `notifications` – In-app student notifications with read status
32. `activity_logs` – User activity audit trail
33. `password_reset_tokens` – SHA-256 hashed, expiring reset tokens
34. `platform_contents` – CMS-managed landing page FAQs & platform content

INSERT INTO jobs(id,data) VALUES (0,'{"id": 0, "title": "Full Stack Developer", "company": "Nova Labs", "location": "Hyderabad", "mode": "Hybrid", "exp": "Fresher", "min": 5, "max": 9, "skills": ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express.js", "MongoDB", "Git"], "duties": ["Build responsive interfaces", "Develop REST APIs", "Integrate databases"]}'::jsonb) ON CONFLICT(id) DO NOTHING;
INSERT INTO jobs(id,data) VALUES (1,'{"id": 1, "title": "Data Analyst", "company": "Pixel Analytics", "location": "Bengaluru", "mode": "Remote", "exp": "Fresher", "min": 4, "max": 7, "skills": ["Python", "SQL", "Excel", "Pandas", "Power BI", "Statistics"], "duties": ["Clean datasets", "Create dashboards", "Communicate insights"]}'::jsonb) ON CONFLICT(id) DO NOTHING;
INSERT INTO jobs(id,data) VALUES (2,'{"id": 2, "title": "Frontend Developer", "company": "Orbit Studio", "location": "Hyderabad", "mode": "On-site", "exp": "Fresher", "min": 4, "max": 8, "skills": ["HTML", "CSS", "JavaScript", "React", "Git", "TypeScript"], "duties": ["Build accessible interfaces", "Test UI components"]}'::jsonb) ON CONFLICT(id) DO NOTHING;
INSERT INTO jobs(id,data) VALUES (3,'{"id": 3, "title": "AI/ML Engineer", "company": "Vector Works", "location": "Pune", "mode": "Hybrid", "exp": "1\u20132 years", "min": 7, "max": 12, "skills": ["Python", "SQL", "Pandas", "Statistics", "Scikit-learn", "PyTorch", "Docker"], "duties": ["Train models", "Evaluate performance", "Deploy models"]}'::jsonb) ON CONFLICT(id) DO NOTHING;
INSERT INTO jobs(id,data) VALUES (4,'{"id": 4, "title": "Backend Developer", "company": "Cloud Finch", "location": "Chennai", "mode": "Remote", "exp": "Fresher", "min": 5, "max": 9, "skills": ["Python", "SQL", "Git", "FastAPI", "Docker", "REST APIs"], "duties": ["Develop APIs", "Maintain databases"]}'::jsonb) ON CONFLICT(id) DO NOTHING;

WITH roles(title, skills, duties, min_salary, max_salary) AS (
    VALUES
    ('Full Stack Developer',
     '["HTML","CSS","JavaScript","React","Node.js","Express.js","PostgreSQL","Git"]'::jsonb,
     '["Build web applications","Develop REST APIs","Integrate databases"]'::jsonb, 5, 10),

    ('Frontend Developer',
     '["HTML","CSS","JavaScript","React","TypeScript","Git"]'::jsonb,
     '["Develop responsive interfaces","Build reusable components","Improve accessibility"]'::jsonb, 4, 9),

    ('Backend Developer',
     '["Node.js","Express.js","SQL","PostgreSQL","Docker","REST APIs","Git"]'::jsonb,
     '["Develop APIs","Maintain databases","Implement authentication"]'::jsonb, 5, 11),

    ('Data Analyst',
     '["Python","SQL","Excel","Pandas","Power BI","Statistics"]'::jsonb,
     '["Analyze datasets","Create dashboards","Prepare business reports"]'::jsonb, 4, 8),

    ('AI/ML Engineer',
     '["Python","SQL","Pandas","Scikit-learn","PyTorch","Docker"]'::jsonb,
     '["Train machine learning models","Evaluate predictions","Deploy models"]'::jsonb, 7, 14),

    ('Data Scientist',
     '["Python","SQL","Statistics","Pandas","NumPy","Scikit-learn"]'::jsonb,
     '["Perform statistical analysis","Build predictive models","Visualize data"]'::jsonb, 6, 13),

    ('DevOps Engineer',
     '["Linux","Git","Docker","Kubernetes","Jenkins","AWS","CI/CD"]'::jsonb,
     '["Automate deployments","Maintain CI/CD pipelines","Monitor infrastructure"]'::jsonb, 5, 12),

    ('Cloud Engineer',
     '["AWS","Azure","Linux","Networking","Docker","Terraform"]'::jsonb,
     '["Manage cloud infrastructure","Configure cloud services","Optimize resources"]'::jsonb, 5, 12),

    ('Cybersecurity Analyst',
     '["Networking","Linux","Python","Cybersecurity","SIEM","Wireshark"]'::jsonb,
     '["Monitor security threats","Analyze vulnerabilities","Investigate incidents"]'::jsonb, 4, 10),

    ('Software Tester',
     '["Java","Python","Selenium","SQL","Postman","Manual Testing"]'::jsonb,
     '["Create test cases","Automate testing","Report software defects"]'::jsonb, 3, 8)
),
numbered_roles AS (
    SELECT *,
           ROW_NUMBER() OVER (ORDER BY title) AS role_no
    FROM roles
),
new_jobs AS (
    SELECT
        title,
        skills,
        duties,
        min_salary,
        max_salary,
        role_no,
        n,
        ROW_NUMBER() OVER (ORDER BY role_no, n) + 4 AS job_id
    FROM numbered_roles
    CROSS JOIN LATERAL generate_series(
        1,
        CASE
            WHEN title IN (
                'Full Stack Developer',
                'Frontend Developer',
                'Backend Developer',
                'Data Analyst',
                'AI/ML Engineer'
            ) THEN 4
            ELSE 5
        END
    ) AS g(n)
)
INSERT INTO jobs (id, data)
SELECT
    job_id,
    jsonb_build_object(
        'id', job_id,
        'title', title,
        'company', (ARRAY[
            'Nexora Technologies',
            'Vertex Digital',
            'BluePeak Solutions',
            'CodeSphere Labs',
            'Innovexa Systems',
            'DataBridge Technologies',
            'CloudNova Solutions',
            'QuantumByte Labs',
            'TechOrbit Systems',
            'NextWave Digital'
        ])[((role_no + n - 2) % 10 + 1)::integer],
        'location', (ARRAY[
            'Hyderabad',
            'Bengaluru',
            'Chennai',
            'Pune',
            'Mumbai',
            'Delhi',
            'Noida',
            'Gurugram',
            'Kochi',
            'Visakhapatnam'
        ])[((role_no * 3 + n - 2) % 10 + 1)::integer],
        'mode', (ARRAY[
            'Hybrid',
            'Remote',
            'On-site'
        ])[((n - 1) % 3 + 1)::integer],
        'exp', CASE
            WHEN n <= 3 THEN 'Fresher'
            ELSE '1–2 years'
        END,
        'min', min_salary + (n - 1) * 0.5,
        'max', max_salary + (n - 1) * 0.5,
        'skills', skills,
        'duties', duties
    )
FROM new_jobs
ON CONFLICT (id) DO NOTHING;

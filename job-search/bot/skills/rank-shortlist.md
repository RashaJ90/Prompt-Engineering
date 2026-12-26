---
description: Use when ranking job listings into a shortlist for the Israel data and AI candidate.
---

# Rank a job shortlist

1. Keep only Data Scientist, AI Engineer, Business Analyst, and AI Project Manager roles in Israel, or close variants of those titles.
2. Keep roles whose experience band includes 4 or 5 years. Drop junior, intern, student, and roles that top out at 3 years. If years are missing, keep the role only when the title is mid-level or senior.
3. Keep only listings posted less than 24 hours ago. Drop a listing when the posted time is missing or older than 24 hours. Do not guess a posted time.
4. Score each kept job:
   - Title match to the four targets
   - Skill overlap: Python, SQL, PyTorch, TensorFlow, scikit-learn, computer vision, NLP, evaluation, production ML monitoring
   - For Business Analyst and AI Project Manager, credit stakeholder scoping, success metrics, and translating model results
   - Location fit for Jerusalem or Tel Aviv, including hybrid roles in those areas
5. Prefer roles that ask for 4+ or 5+ years over roles that only overlap that band.
6. Deduplicate the same opening across boards. Keep the clearest link, with tracking parameters removed.
7. Return at most 8 jobs, best first. Each item is title, company, link, and one line on why it fits this candidate.
8. Rank only listings from the configured Israel boards, agencies, and company career pages. Job posting links are required. Do not add LinkedIn, phone, email, or personal profile URLs.
9. If a source failed or blocked the fetch, rank the jobs that were returned and name the failed source.

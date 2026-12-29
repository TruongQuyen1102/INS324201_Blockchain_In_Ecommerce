const fs = require('fs');
const path = require('path');
const express = require('express');
const { pool } = require('../../config/db');

const router = express.Router();
const THUMB_DIR = path.join(__dirname, '..', '..', '..', 'uploads', 'thumbnails');

function formatShortDate(dt) {
  if (!dt) return null;
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function parseSyllabus(raw) {
  let highlights = [];
  let lectures = [];
  let whatLearnersMaster = [];

  if (!raw) return { highlights, lectures, whatLearnersMaster };

  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      if (parsed.every((x) => typeof x === 'string')) {
        // Seed format in g6_stablecoin.sql: ["Intro","ERC-20","Hardhat","Security"]
        highlights = parsed;
        whatLearnersMaster = parsed.map((topic) => `${topic} — Core Concepts & Hands-On Lab`);
        lectures = parsed.map((topic, idx) => ({
          id: `lec-${idx + 1}`,
          title: `${topic} Walkthrough`,
          duration: `${16 + idx * 3} min`,
        }));
      } else {
        lectures = parsed.map((item, idx) => ({
          id: item.id || `lec-${idx + 1}`,
          title: item.title || `Lecture ${idx + 1}`,
          duration: item.duration || '20 min',
        }));
        highlights = lectures.slice(0, 4).map((l) => l.title.split(' ')[0]);
        whatLearnersMaster = lectures.slice(0, 4).map((l) => l.title);
      }
    } else if (parsed && typeof parsed === 'object') {
      highlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
      whatLearnersMaster = Array.isArray(parsed.what_learners_master)
        ? parsed.what_learners_master
        : highlights;
      lectures = Array.isArray(parsed.lectures)
        ? parsed.lectures.map((l, idx) => ({
            id: l.id || `lec-${idx + 1}`,
            title: l.title || `Lecture ${idx + 1}`,
            duration: l.duration || '20 min',
          }))
        : [];
    }
  } catch {
    // plain text fallback
    highlights = [String(raw).slice(0, 32)];
  }

  return { highlights, lectures, whatLearnersMaster };
}

function mapCourseRow(row) {
  const { highlights, lectures, whatLearnersMaster } = parseSyllabus(row.syllabus);
  return {
    course_id: row.course_id,
    course_code: row.course_code,
    title: row.title,
    category_id: row.category_id,
    category_name: row.category_name,
    instructor_name: row.instructor_name,
    difficulty_level: row.difficulty_level,
    description: row.description || '',
    highlights,
    what_learners_master:
      whatLearnersMaster.length > 0
        ? whatLearnersMaster
        : ['Core Architecture & Hands-On Practice', 'Verified Completion Certificate'],
    price_usd: Number(row.price_usd),
    price_stablecoin: Number(row.price_stablecoin),
    thumbnail_url: row.thumbnail_url || null,
    rating: Number(row.rating || 0),
    visibility_status: row.visibility_status,
    published_at: formatShortDate(row.published_at),
    updated_at: formatShortDate(row.updated_at) || formatShortDate(row.created_at),
    enrollments_count: Number(row.enrollments_count || 0),
    avg_completion: Number(row.avg_completion || 0),
    lectures,
  };
}

const COURSE_SELECT_SQL = `
  SELECT cr.*,
         cat.category_name,
         COUNT(DISTINCT CASE WHEN e.access_status IN ('Active', 'Provisional') THEN e.enrollment_id END) AS enrollments_count,
         COALESCE(AVG(CASE WHEN e.access_status IN ('Active', 'Provisional') THEN e.progress_percent END), 0) AS avg_completion
  FROM courses cr
  JOIN categories cat ON cat.category_id = cr.category_id
  LEFT JOIN enrollments e ON e.course_id = cr.course_id
`;

// GET /api/sales/courses (FR_S_003 — all courses regardless of visibility)
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `${COURSE_SELECT_SQL}
       GROUP BY cr.course_id
       ORDER BY cr.course_id ASC`
    );
    return res.json({ courses: rows.map(mapCourseRow) });
  } catch (err) {
    console.error('Sales get courses error:', err);
    return res.status(500).json({ message: 'Failed to load catalog courses.' });
  }
});

// POST /api/sales/courses/upload-thumbnail — upload course cover image (base64 dataUrl)
router.post('/upload-thumbnail', async (req, res) => {
  try {
    const { dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ message: 'Missing image dataUrl.' });
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ message: 'Unsupported image format. Use PNG, JPG, WEBP, or GIF.' });
    }
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      return res.status(400).json({ message: 'Image must be 4MB or smaller.' });
    }

    fs.mkdirSync(THUMB_DIR, { recursive: true });
    const fileName = `course-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    fs.writeFileSync(path.join(THUMB_DIR, fileName), buffer);

    const url = `${req.protocol}://${req.get('host')}/uploads/thumbnails/${fileName}`;
    return res.status(201).json({ url });
  } catch (err) {
    console.error('Upload thumbnail error:', err);
    return res.status(500).json({ message: 'Failed to upload course thumbnail.' });
  }
});

// GET /api/sales/courses/:courseCode
router.get('/:courseCode', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${COURSE_SELECT_SQL}
       WHERE UPPER(cr.course_code) = UPPER(?)
       GROUP BY cr.course_id
       LIMIT 1`,
      [req.params.courseCode]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    return res.json({ course: mapCourseRow(rows[0]) });
  } catch (err) {
    console.error('Sales get course detail error:', err);
    return res.status(500).json({ message: 'Failed to load course details.' });
  }
});

// POST /api/sales/courses (FR_S_004 — create new course)
router.post('/', async (req, res) => {
  try {
    const {
      course_code,
      title,
      category_id,
      instructor_name,
      difficulty_level = 'Intermediate',
      description = '',
      price_usd,
      price_stablecoin,
      visibility_status = 'Draft',
      highlights = [],
      what_learners_master = [],
      lectures = [],
      thumbnail_url = null,
    } = req.body || {};

    const cleanCode = (course_code || '').trim().toUpperCase();
    const cleanTitle = (title || '').trim();
    const cleanInstructor = (instructor_name || '').trim();

    if (!cleanCode || !cleanTitle || !cleanInstructor || !category_id) {
      return res.status(400).json({
        message: 'Course code, title, category, and instructor name are required.',
      });
    }

    const numUsd = Number(price_usd);
    const numStable = price_stablecoin !== undefined ? Number(price_stablecoin) : numUsd;
    if (Number.isNaN(numUsd) || numUsd < 0 || Number.isNaN(numStable) || numStable < 0) {
      return res.status(400).json({ message: 'Tuition pricing must be a valid non-negative number.' });
    }

    const allowedVisibility = ['Published', 'Hidden', 'Draft'];
    const safeVisibility = allowedVisibility.includes(visibility_status)
      ? visibility_status
      : 'Draft';

    const [dup] = await pool.query(
      'SELECT course_id FROM courses WHERE UPPER(course_code) = ? LIMIT 1',
      [cleanCode]
    );
    if (dup.length > 0) {
      return res.status(409).json({ message: `Course code ${cleanCode} already exists.` });
    }

    const syllabusJson = JSON.stringify({
      highlights: Array.isArray(highlights) ? highlights : [],
      what_learners_master: Array.isArray(what_learners_master) ? what_learners_master : [],
      lectures: Array.isArray(lectures) ? lectures : [],
    });

    const publishedAt = safeVisibility === 'Published' ? new Date() : null;

    const [result] = await pool.query(
      `INSERT INTO courses
        (category_id, course_code, title, description, syllabus, instructor_name,
         difficulty_level, price_usd, price_stablecoin, thumbnail_url, rating,
         visibility_status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, ?)`,
      [
        Number(category_id),
        cleanCode,
        cleanTitle,
        description.trim(),
        syllabusJson,
        cleanInstructor,
        difficulty_level,
        numUsd,
        numStable,
        thumbnail_url,
        safeVisibility,
        publishedAt,
      ]
    );

    const [rows] = await pool.query(
      `${COURSE_SELECT_SQL}
       WHERE cr.course_id = ?
       GROUP BY cr.course_id
       LIMIT 1`,
      [result.insertId]
    );

    return res.status(201).json({ course: mapCourseRow(rows[0]) });
  } catch (err) {
    console.error('Sales create course error:', err);
    return res.status(500).json({ message: 'Failed to create course.' });
  }
});

// PUT /api/sales/courses/:courseCode (FR_S_005 — edit course details, pricing & syllabus)
router.put('/:courseCode', async (req, res) => {
  try {
    const [existingRows] = await pool.query(
      'SELECT * FROM courses WHERE UPPER(course_code) = UPPER(?) LIMIT 1',
      [req.params.courseCode]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    const existing = existingRows[0];
    const body = req.body || {};

    const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
    const nextCategoryId =
      body.category_id !== undefined ? Number(body.category_id) : existing.category_id;
    const nextInstructor =
      body.instructor_name !== undefined
        ? String(body.instructor_name).trim()
        : existing.instructor_name;
    const nextLevel =
      body.difficulty_level !== undefined ? body.difficulty_level : existing.difficulty_level;
    const nextDesc =
      body.description !== undefined ? String(body.description).trim() : existing.description;
    const nextUsd = body.price_usd !== undefined ? Number(body.price_usd) : Number(existing.price_usd);
    const nextStable =
      body.price_stablecoin !== undefined
        ? Number(body.price_stablecoin)
        : Number(existing.price_stablecoin);
    const nextVis =
      body.visibility_status && ['Published', 'Hidden', 'Draft'].includes(body.visibility_status)
        ? body.visibility_status
        : existing.visibility_status;

    const currentParsed = parseSyllabus(existing.syllabus);
    const nextSyllabus = JSON.stringify({
      highlights: Array.isArray(body.highlights) ? body.highlights : currentParsed.highlights,
      what_learners_master: Array.isArray(body.what_learners_master)
        ? body.what_learners_master
        : currentParsed.whatLearnersMaster,
      lectures: Array.isArray(body.lectures) ? body.lectures : currentParsed.lectures,
    });

    const nextPublishedAt =
      nextVis === 'Published' && !existing.published_at ? new Date() : existing.published_at;
    const nextThumb =
      body.thumbnail_url !== undefined ? body.thumbnail_url || null : existing.thumbnail_url;

    await pool.query(
      `UPDATE courses
       SET category_id = ?, title = ?, description = ?, syllabus = ?, instructor_name = ?,
           difficulty_level = ?, price_usd = ?, price_stablecoin = ?, thumbnail_url = ?,
           visibility_status = ?, published_at = ?
       WHERE course_id = ?`,
      [
        nextCategoryId,
        nextTitle,
        nextDesc,
        nextSyllabus,
        nextInstructor,
        nextLevel,
        nextUsd,
        nextStable,
        nextThumb,
        nextVis,
        nextPublishedAt,
        existing.course_id,
      ]
    );

    const [rows] = await pool.query(
      `${COURSE_SELECT_SQL}
       WHERE cr.course_id = ?
       GROUP BY cr.course_id
       LIMIT 1`,
      [existing.course_id]
    );

    return res.json({ course: mapCourseRow(rows[0]) });
  } catch (err) {
    console.error('Sales update course error:', err);
    return res.status(500).json({ message: 'Failed to update course.' });
  }
});

// PATCH /api/sales/courses/:courseCode/visibility (FR_S_006 — toggle Published / Hidden / Draft)
router.patch('/:courseCode/visibility', async (req, res) => {
  try {
    const { visibility_status } = req.body || {};
    if (!['Published', 'Hidden', 'Draft'].includes(visibility_status)) {
      return res.status(400).json({
        message: 'visibility_status must be Published, Hidden, or Draft.',
      });
    }

    const [existingRows] = await pool.query(
      'SELECT course_id, published_at FROM courses WHERE UPPER(course_code) = UPPER(?) LIMIT 1',
      [req.params.courseCode]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Course not found.' });
    }

    const courseId = existingRows[0].course_id;
    const nextPublishedAt =
      visibility_status === 'Published' && !existingRows[0].published_at
        ? new Date()
        : existingRows[0].published_at;

    await pool.query(
      'UPDATE courses SET visibility_status = ?, published_at = ? WHERE course_id = ?',
      [visibility_status, nextPublishedAt, courseId]
    );

    const [rows] = await pool.query(
      `${COURSE_SELECT_SQL}
       WHERE cr.course_id = ?
       GROUP BY cr.course_id
       LIMIT 1`,
      [courseId]
    );

    return res.json({ course: mapCourseRow(rows[0]) });
  } catch (err) {
    console.error('Sales visibility update error:', err);
    return res.status(500).json({ message: 'Failed to update course visibility.' });
  }
});

module.exports = router;

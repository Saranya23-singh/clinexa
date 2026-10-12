import os
import sqlite3
import hashlib
import secrets
import json
import uuid
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List, Tuple

logger = logging.getLogger("clinexa.db_service")

DB_PATH = "data/processed/clinexa_user.sqlite"


class DatabaseService:
    _instance: Optional['DatabaseService'] = None

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_tables()
        self._seed_demo_account()

    @classmethod
    def get_instance(cls, db_path: str = DB_PATH) -> 'DatabaseService':
        if cls._instance is None:
            cls._instance = DatabaseService(db_path=db_path)
        return cls._instance

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA journal_mode = WAL")
        return conn

    def _init_tables(self):
        with self._get_connection() as conn:
            # Users table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                display_name TEXT NOT NULL,
                age INTEGER,
                sex TEXT,
                clinical_context TEXT,
                family_history TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """)

            # Auth Sessions / Bearer Tokens table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS auth_tokens (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """)

            # Screening Sessions table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS screening_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                session_date TEXT NOT NULL,
                status TEXT NOT NULL,
                status_message TEXT,
                narrative TEXT NOT NULL,
                demographics_json TEXT,
                observations_json TEXT,
                candidates_json TEXT,
                evidence_summary_json TEXT,
                notes TEXT,
                is_completed BOOLEAN DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """)

            # Symptom Tracking Timeline table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS symptoms_timeline (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                symptom_name TEXT NOT NULL,
                hpo_id TEXT,
                hpo_term TEXT,
                status TEXT NOT NULL DEFAULT 'PRESENT',
                severity TEXT DEFAULT 'UNKNOWN',
                progression TEXT DEFAULT 'UNKNOWN',
                recorded_date TEXT NOT NULL,
                notes TEXT,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """)

            # Clinical Reminders table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS reminders (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                reminder_type TEXT NOT NULL,
                due_date TEXT NOT NULL,
                completed BOOLEAN DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """)

            # AI Companion Chat History table
            conn.execute("""
            CREATE TABLE IF NOT EXISTS companion_chats (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL,
                message TEXT NOT NULL,
                session_context_id TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """)

            # Indexes
            conn.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_tokens_user ON auth_tokens(user_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_screening_user ON screening_sessions(user_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_symptoms_user ON symptoms_timeline(user_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id)")

            # Safe Schema Migration for screening_sessions
            cursor = conn.execute("PRAGMA table_info(screening_sessions)")
            rows = cursor.fetchall()
            existing_cols = set()
            for r in rows:
                if isinstance(r, sqlite3.Row):
                    existing_cols.add(r["name"])
                elif len(r) > 1:
                    existing_cols.add(r[1])
            
            migrations = [
                ("status_reason", "TEXT"),
                ("questionnaires_json", "TEXT"),
                ("clarifying_responses_json", "TEXT"),
                ("common_differentials_json", "TEXT"),
                ("doctor_prep_json", "TEXT"),
            ]
            for col_name, col_type in migrations:
                if col_name not in existing_cols:
                    try:
                        conn.execute(f"ALTER TABLE screening_sessions ADD COLUMN {col_name} {col_type}")
                    except sqlite3.OperationalError:
                        # Column already exists
                        pass

            conn.commit()


    # --- Password & Token Security ---
    def _hash_password(self, password: str, salt: Optional[str] = None) -> Tuple[str, str]:
        if salt is None:
            salt = secrets.token_hex(16)
        key = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            salt.encode('utf-8'),
            100000
        )
        return key.hex(), salt

    def _verify_password(self, password: str, stored_hash: str, salt: str) -> bool:
        computed_hash, _ = self._hash_password(password, salt=salt)
        return secrets.compare_digest(computed_hash, stored_hash)

    # --- Seed Demo Account ---
    def _seed_demo_account(self):
        try:
            demo_email = "clinician@clinexa.org"
            if not self.get_user_by_email(demo_email):
                demo_user = self.create_user(
                    email=demo_email,
                    password="Password123!",
                    display_name="Dr. Alex Rivera",
                    age=38,
                    sex="Female",
                    clinical_context="Clinical Genetics & Rare Disease Research Consultant",
                    family_history="No personal hereditary disorders reported."
                )
                logger.info(f"Seeded demo account: {demo_email}")

                # Seed sample completed screenings for demo
                self.save_screening_session(
                    session_id="CLX-DEMO-001",
                    user_id=demo_user["id"],
                    session_date="2026-09-15",
                    status="POTENTIAL_RARE_DISEASE_PATTERN",
                    status_message="Potential rare-disease phenotype pattern identified. High-specificity multi-phenotype alignment detected.",
                    narrative="Patient exhibits progressive muscle weakness, difficulty climbing stairs, recurrent falls, and macrocephaly.",
                    demographics={"age": 12, "sex": "male", "onset_age": 4},
                    observations=[
                        {"original_text": "progressive muscle weakness", "hpo_id": "HP:0003323", "hpo_term": "Progressive muscle weakness", "status": "PRESENT", "information_content": 12.17},
                        {"original_text": "difficulty climbing stairs", "hpo_id": "HP:0003551", "hpo_term": "Difficulty climbing stairs", "status": "PRESENT", "information_content": 11.63},
                        {"original_text": "recurrent falls", "hpo_id": "HP:0002527", "hpo_term": "Falls", "status": "PRESENT", "information_content": 12.15},
                        {"original_text": "macrocephaly", "hpo_id": "HP:0000256", "hpo_term": "Macrocephaly", "status": "PRESENT", "information_content": 8.69}
                    ],
                    candidates=[
                        {"disease_id": "ORPHA:399805", "name": "Male infertility with teratozoospermia due to single gene mutation", "screening_score": 39.95, "coverage": 1.0},
                        {"disease_id": "ORPHA:755", "name": "Leydig cell hypoplasia", "screening_score": 39.95, "coverage": 1.0}
                    ],
                    evidence_summary={"total_patient_observations": 4, "active_present_phenotypes": 4, "total_patient_ic": 44.64, "max_candidate_score": 39.95},
                    notes="Recommended pediatric neurology and genetic sequencing review."
                )

                self.save_screening_session(
                    session_id="CLX-DEMO-002",
                    user_id=demo_user["id"],
                    session_date="2026-09-28",
                    status="NO_SIGNIFICANT_RARE_DISEASE_PATTERN",
                    status_message="No significant rare-disease phenotype pattern detected. Symptoms represent common complaints.",
                    narrative="Patient reports bilateral knee stiffness after physical activity and mild fatigue.",
                    demographics={"age": 52, "sex": "female"},
                    observations=[
                        {"original_text": "knee stiffness", "hpo_id": "HP:0001387", "hpo_term": "Joint stiffness", "status": "PRESENT", "information_content": 5.2},
                        {"original_text": "fatigue", "hpo_id": "HP:0012378", "hpo_term": "Fatigue", "status": "PRESENT", "information_content": 3.1}
                    ],
                    candidates=[],
                    evidence_summary={"total_patient_observations": 2, "active_present_phenotypes": 2, "total_patient_ic": 8.3, "max_candidate_score": 0.0},
                    notes="Consistent with common degenerative/musculoskeletal pattern."
                )

                # Seed symptoms timeline
                self.record_symptom(
                    user_id=demo_user["id"],
                    symptom_name="Progressive muscle weakness",
                    hpo_id="HP:0003323",
                    hpo_term="Progressive muscle weakness",
                    status="PRESENT",
                    severity="MODERATE",
                    progression="PROGRESSIVE",
                    recorded_date="2026-09-15",
                    notes="Observed during ambulation"
                )
                self.record_symptom(
                    user_id=demo_user["id"],
                    symptom_name="Difficulty climbing stairs",
                    hpo_id="HP:0003551",
                    hpo_term="Difficulty climbing stairs",
                    status="PRESENT",
                    severity="MILD",
                    progression="STABLE",
                    recorded_date="2026-09-15"
                )

                # Seed reminders
                self.create_reminder(
                    user_id=demo_user["id"],
                    title="Follow-up CPK and EMG clinical assessment",
                    reminder_type="APPOINTMENT",
                    due_date="2026-10-25"
                )
                self.create_reminder(
                    user_id=demo_user["id"],
                    title="Log weekly mobility and motor symptom check-in",
                    reminder_type="SYMPTOM_CHECK",
                    due_date="2026-10-18"
                )
        except Exception as e:
            logger.warning(f"Demo seeding note: {e}")

    # --- User Management ---
    def create_user(self, email: str, password: str, display_name: str, age: Optional[int] = None, sex: Optional[str] = None, clinical_context: Optional[str] = None, family_history: Optional[str] = None) -> Dict[str, Any]:
        clean_email = email.strip().lower()
        pwd_hash, salt = self._hash_password(password)
        user_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        with self._get_connection() as conn:
            conn.execute("""
            INSERT INTO users (id, email, password_hash, salt, display_name, age, sex, clinical_context, family_history, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (user_id, clean_email, pwd_hash, salt, display_name.strip(), age, sex, clinical_context, family_history, now, now))
            conn.commit()

        return self.get_user_by_id(user_id)

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        clean_email = email.strip().lower()
        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,))
            row = cur.fetchone()
            return dict(row) if row else None

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT id, email, display_name, age, sex, clinical_context, family_history, created_at, updated_at FROM users WHERE id = ?", (user_id,))
            row = cur.fetchone()
            return dict(row) if row else None

    def update_user_profile(self, user_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        allowed = {"display_name", "age", "sex", "clinical_context", "family_history"}
        filtered = {k: v for k, v in updates.items() if k in allowed and v is not None}
        if not filtered:
            return self.get_user_by_id(user_id)

        filtered["updated_at"] = datetime.utcnow().isoformat()
        set_clause = ", ".join(f"{k} = ?" for k in filtered.keys())
        values = list(filtered.values()) + [user_id]

        with self._get_connection() as conn:
            conn.execute(f"UPDATE users SET {set_clause} WHERE id = ?", values)
            conn.commit()

        return self.get_user_by_id(user_id)

    def delete_user(self, user_id: str) -> bool:
        with self._get_connection() as conn:
            cur = conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
            conn.commit()
            return cur.rowcount > 0

    # --- Authentication & Sessions ---
    def authenticate_user(self, email: str, password: str) -> Optional[Dict[str, Any]]:
        user = self.get_user_by_email(email)
        if not user:
            return None
        if not self._verify_password(password, user["password_hash"], user["salt"]):
            return None
        return self.get_user_by_id(user["id"])

    def create_auth_token(self, user_id: str, days_valid: int = 30) -> str:
        token = secrets.token_urlsafe(32)
        now = datetime.utcnow()
        expires = now + timedelta(days=days_valid)

        with self._get_connection() as conn:
            conn.execute("""
            INSERT INTO auth_tokens (token, user_id, created_at, expires_at)
            VALUES (?, ?, ?, ?)
            """, (token, user_id, now.isoformat(), expires.isoformat()))
            conn.commit()

        return token

    def get_user_from_token(self, token: str) -> Optional[Dict[str, Any]]:
        now = datetime.utcnow().isoformat()
        with self._get_connection() as conn:
            cur = conn.execute("""
            SELECT u.id, u.email, u.display_name, u.age, u.sex, u.clinical_context, u.family_history, u.created_at, u.updated_at
            FROM auth_tokens t
            JOIN users u ON t.user_id = u.id
            WHERE t.token = ? AND t.expires_at > ?
            """, (token, now))
            row = cur.fetchone()
            return dict(row) if row else None

    def revoke_auth_token(self, token: str) -> bool:
        with self._get_connection() as conn:
            cur = conn.execute("DELETE FROM auth_tokens WHERE token = ?", (token,))
            conn.commit()
            return cur.rowcount > 0

    # --- Screening Sessions ---
    def save_screening_session(
        self,
        user_id: str,
        status: str,
        narrative: str,
        session_id: Optional[str] = None,
        session_date: Optional[str] = None,
        status_message: Optional[str] = None,
        status_reason: Optional[str] = None,
        demographics: Optional[Dict[str, Any]] = None,
        observations: Optional[List[Dict[str, Any]]] = None,
        candidates: Optional[List[Dict[str, Any]]] = None,
        evidence_summary: Optional[Dict[str, Any]] = None,
        notes: Optional[str] = None,
        is_completed: bool = True,
        questionnaires: Optional[Dict[str, Any]] = None,
        clarifying_responses: Optional[List[Dict[str, Any]]] = None,
        common_differentials: Optional[List[Dict[str, Any]]] = None,
        doctor_prep: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        if not session_id:
            session_id = f"CLX-{secrets.token_hex(4).upper()}"
        if not session_date:
            session_date = datetime.utcnow().strftime("%Y-%m-%d")
        now = datetime.utcnow().isoformat()

        with self._get_connection() as conn:
            conn.execute("""
            INSERT OR REPLACE INTO screening_sessions (
                id, user_id, session_date, status, status_message, status_reason, narrative,
                demographics_json, observations_json, candidates_json, evidence_summary_json,
                questionnaires_json, clarifying_responses_json, common_differentials_json, doctor_prep_json,
                notes, is_completed, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id,
                user_id,
                session_date,
                status,
                status_message or "",
                status_reason or "",
                narrative,
                json.dumps(demographics) if demographics else None,
                json.dumps(observations) if observations else None,
                json.dumps(candidates) if candidates else None,
                json.dumps(evidence_summary) if evidence_summary else None,
                json.dumps(questionnaires) if questionnaires else None,
                json.dumps(clarifying_responses) if clarifying_responses else None,
                json.dumps(common_differentials) if common_differentials else None,
                json.dumps(doctor_prep) if doctor_prep else None,
                notes,
                1 if is_completed else 0,
                now,
                now
            ))
            conn.commit()

        return self.get_screening_session(session_id, user_id)

    def get_screening_session(self, session_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM screening_sessions WHERE id = ? AND user_id = ?", (session_id, user_id))
            row = cur.fetchone()
            if not row:
                return None
            res = dict(row)
            res["demographics"] = json.loads(res["demographics_json"]) if res.get("demographics_json") else None
            res["observations"] = json.loads(res["observations_json"]) if res.get("observations_json") else []
            res["candidates"] = json.loads(res["candidates_json"]) if res.get("candidates_json") else []
            res["evidence_summary"] = json.loads(res["evidence_summary_json"]) if res.get("evidence_summary_json") else {}
            res["questionnaires"] = json.loads(res["questionnaires_json"]) if res.get("questionnaires_json") else None
            res["clarifying_responses"] = json.loads(res["clarifying_responses_json"]) if res.get("clarifying_responses_json") else []
            res["common_differentials"] = json.loads(res["common_differentials_json"]) if res.get("common_differentials_json") else []
            res["doctor_prep"] = json.loads(res["doctor_prep_json"]) if res.get("doctor_prep_json") else None
            return res

    def list_user_screenings(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("""
            SELECT *
            FROM screening_sessions
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """, (user_id, limit))
            rows = cur.fetchall()
            result = []
            for r in rows:
                item = dict(r)
                item["demographics"] = json.loads(item["demographics_json"]) if item.get("demographics_json") else None
                item["observations"] = json.loads(item["observations_json"]) if item.get("observations_json") else []
                item["candidates"] = json.loads(item["candidates_json"]) if item.get("candidates_json") else []
                item["evidence_summary"] = json.loads(item["evidence_summary_json"]) if item.get("evidence_summary_json") else {}
                item["questionnaires"] = json.loads(item["questionnaires_json"]) if item.get("questionnaires_json") else None
                item["clarifying_responses"] = json.loads(item["clarifying_responses_json"]) if item.get("clarifying_responses_json") else []
                item["common_differentials"] = json.loads(item["common_differentials_json"]) if item.get("common_differentials_json") else []
                item["doctor_prep"] = json.loads(item["doctor_prep_json"]) if item.get("doctor_prep_json") else None
                result.append(item)
            return result


    def delete_screening_session(self, session_id: str, user_id: str) -> bool:
        with self._get_connection() as conn:
            cur = conn.execute("DELETE FROM screening_sessions WHERE id = ? AND user_id = ?", (session_id, user_id))
            conn.commit()
            return cur.rowcount > 0

    # --- Symptoms Timeline ---
    def record_symptom(
        self,
        user_id: str,
        symptom_name: str,
        hpo_id: Optional[str] = None,
        hpo_term: Optional[str] = None,
        status: str = "PRESENT",
        severity: str = "UNKNOWN",
        progression: str = "UNKNOWN",
        recorded_date: Optional[str] = None,
        notes: Optional[str] = None
    ) -> Dict[str, Any]:
        symptom_id = str(uuid.uuid4())
        if not recorded_date:
            recorded_date = datetime.utcnow().strftime("%Y-%m-%d")

        with self._get_connection() as conn:
            conn.execute("""
            INSERT INTO symptoms_timeline (id, user_id, symptom_name, hpo_id, hpo_term, status, severity, progression, recorded_date, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (symptom_id, user_id, symptom_name.strip(), hpo_id, hpo_term, status, severity, progression, recorded_date, notes))
            conn.commit()

        return {"id": symptom_id, "user_id": user_id, "symptom_name": symptom_name, "hpo_id": hpo_id, "hpo_term": hpo_term, "status": status, "severity": severity, "progression": progression, "recorded_date": recorded_date, "notes": notes}

    def list_user_symptoms(self, user_id: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM symptoms_timeline WHERE user_id = ? ORDER BY recorded_date DESC, rowid DESC", (user_id,))
            return [dict(r) for r in cur.fetchall()]

    def update_symptom(self, symptom_id: str, user_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        allowed = {"status", "severity", "progression", "notes"}
        filtered = {k: v for k, v in updates.items() if k in allowed and v is not None}
        if not filtered:
            return None
        set_clause = ", ".join(f"{k} = ?" for k in filtered.keys())
        values = list(filtered.values()) + [symptom_id, user_id]

        with self._get_connection() as conn:
            conn.execute(f"UPDATE symptoms_timeline SET {set_clause} WHERE id = ? AND user_id = ?", values)
            conn.commit()

        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM symptoms_timeline WHERE id = ? AND user_id = ?", (symptom_id, user_id))
            row = cur.fetchone()
            return dict(row) if row else None

    def delete_symptom(self, symptom_id: str, user_id: str) -> bool:
        with self._get_connection() as conn:
            cur = conn.execute("DELETE FROM symptoms_timeline WHERE id = ? AND user_id = ?", (symptom_id, user_id))
            conn.commit()
            return cur.rowcount > 0

    # --- Reminders ---
    def create_reminder(self, user_id: str, title: str, reminder_type: str, due_date: str) -> Dict[str, Any]:
        rem_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()
        with self._get_connection() as conn:
            conn.execute("""
            INSERT INTO reminders (id, user_id, title, reminder_type, due_date, completed, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
            """, (rem_id, user_id, title.strip(), reminder_type, due_date, now))
            conn.commit()
        return {"id": rem_id, "user_id": user_id, "title": title, "reminder_type": reminder_type, "due_date": due_date, "completed": False}

    def list_user_reminders(self, user_id: str) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM reminders WHERE user_id = ? ORDER BY due_date ASC", (user_id,))
            return [dict(r) for r in cur.fetchall()]

    def toggle_reminder(self, reminder_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT completed FROM reminders WHERE id = ? AND user_id = ?", (reminder_id, user_id))
            row = cur.fetchone()
            if not row:
                return None
            new_val = 0 if row["completed"] else 1
            conn.execute("UPDATE reminders SET completed = ? WHERE id = ? AND user_id = ?", (new_val, reminder_id, user_id))
            conn.commit()
            cur = conn.execute("SELECT * FROM reminders WHERE id = ? AND user_id = ?", (reminder_id, user_id))
            return dict(cur.fetchone())

    # --- AI Companion Chat History ---
    def save_chat_message(self, user_id: str, role: str, message: str, session_context_id: Optional[str] = None) -> Dict[str, Any]:
        chat_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()
        with self._get_connection() as conn:
            conn.execute("""
            INSERT INTO companion_chats (id, user_id, role, message, session_context_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """, (chat_id, user_id, role, message, session_context_id, now))
            conn.commit()
        return {"id": chat_id, "user_id": user_id, "role": role, "message": message, "session_context_id": session_context_id, "created_at": now}

    def get_chat_history(self, user_id: str, limit: int = 30) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cur = conn.execute("SELECT * FROM companion_chats WHERE user_id = ? ORDER BY created_at ASC LIMIT ?", (user_id, limit))
            return [dict(r) for r in cur.fetchall()]

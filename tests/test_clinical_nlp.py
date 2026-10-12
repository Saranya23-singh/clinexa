import pytest
from backend.nlp.clinical_analyzer import ClinicalNLPAnalyzer
from backend.models.observation import ObservationStatus, ProgressionType


@pytest.fixture(scope="module")
def analyzer():
    return ClinicalNLPAnalyzer()


def test_1_present_symptom(analyzer):
    res = analyzer.analyze("I have hand tremors.")
    assert len(res.observations) >= 1
    obs = [o for o in res.observations if o.hpo_id]
    assert len(obs) >= 1
    assert obs[0].status == ObservationStatus.PRESENT
    assert "tremor" in obs[0].hpo_term.lower() or "tremor" in obs[0].original_text.lower()


def test_2_absent_symptom(analyzer):
    res = analyzer.analyze("I do not have hand tremors.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.ABSENT


def test_3_progressive_weakness_legs(analyzer):
    res = analyzer.analyze("I have progressive weakness in my legs.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.PRESENT
    assert obs.progression == ProgressionType.PROGRESSIVE
    assert obs.body_site == "legs"


def test_4_family_history_mother(analyzer):
    res = analyzer.analyze("My mother has progressive muscle weakness.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.FAMILY_HISTORY
    assert obs.relative == "mother"


def test_5_historical_context(analyzer):
    res = analyzer.analyze("I had seizures as a child but have not had them for ten years.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.HISTORICAL or obs.status == ObservationStatus.ABSENT


def test_6_present_and_absent(analyzer):
    res = analyzer.analyze("I have back pain but no muscle weakness.")
    assert len(res.observations) >= 2
    status_map = {o.original_text.lower(): o.status for o in res.observations}

    back_obs = [o for o in res.observations if "back" in o.original_text.lower()]
    weak_obs = [o for o in res.observations if "weakness" in o.original_text.lower()]

    assert len(back_obs) >= 1 and back_obs[0].status == ObservationStatus.PRESENT
    assert len(weak_obs) >= 1 and weak_obs[0].status == ObservationStatus.ABSENT


def test_7_intermittent_headache(analyzer):
    res = analyzer.analyze("I sometimes experience headaches.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.PRESENT
    assert obs.progression == ProgressionType.INTERMITTENT


def test_8_knee_pain_duration(analyzer):
    res = analyzer.analyze("I have had knee pain for three months.")
    assert len(res.observations) >= 1
    obs = res.observations[0]
    assert obs.status == ObservationStatus.PRESENT
    assert obs.duration_months == 3


def test_9_no_symptoms(analyzer):
    res = analyzer.analyze("I have no symptoms.")
    present_hpo_obs = [o for o in res.observations if o.status == ObservationStatus.PRESENT and o.hpo_id]
    assert len(present_hpo_obs) == 0


def test_10_family_and_patient_negation(analyzer):
    res = analyzer.analyze("My father has seizures, but I have never had seizures.")
    assert len(res.observations) >= 2
    fam_obs = [o for o in res.observations if o.status == ObservationStatus.FAMILY_HISTORY]
    abs_obs = [o for o in res.observations if o.status == ObservationStatus.ABSENT]

    assert len(fam_obs) >= 1 and fam_obs[0].relative == "father"
    assert len(abs_obs) >= 1


def test_11_unrelated_text_no_fabrication(analyzer):
    res = analyzer.analyze("I like reading books in the park.")
    present_hpo_obs = [o for o in res.observations if o.status == ObservationStatus.PRESENT and o.hpo_id]
    assert len(present_hpo_obs) == 0

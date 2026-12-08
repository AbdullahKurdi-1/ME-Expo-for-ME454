# Narration script: one entry per spoken phrase. Edit text here, then run `python src/make_voice.py`.
# Phrases are synthesized separately so each can be placed on the timeline (see timeline.py).
LINES = [
    ("hook",     "The sun sets. The grid can't."),
    ("problem",  "In our model, the kingdom needs five hundred terawatt-hours a year, all from oil and gas."),
    ("mission",  "Our mission: replace a quarter with clean power, and cut emissions by at least thirty percent."),
    ("solar",    "Solar works by day."),
    ("wind",     "Wind complements it."),
    ("night",    "Nuclear and batteries carry the night, replacing oil first."),
    ("res_a",    "The result?"),
    ("res_b",    "A hundred and twenty-five terawatt-hours of clean electricity,"),
    ("res_c",    "about thirty-five percent lower emissions,"),
    ("res_d",    "and roughly half a million barrels of oil freed each day."),
    ("outro",    "Explore the mix. Power the kingdom."),
]
VOICE = "am_michael"   # Kokoro-82M synthetic voice (Apache-2.0 model); not a real person's voice
SPEED = 1.08

import json
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="Afraud AI", page_icon="🛡️", layout="wide")

# Remove Streamlit's default padding and chrome so the demo fills the page.
st.markdown(
    """
    <style>
      .block-container {padding: 0 !important; max-width: 100% !important;}
      header[data-testid="stHeader"], footer, #MainMenu {display: none !important;}
      iframe {border: 0; display: block;}
    </style>
    """,
    unsafe_allow_html=True,
)

html = (Path(__file__).parent / "index.html").read_text(encoding="utf-8")

# Optional: on Streamlit there is no /api route, so the page can post straight to Make.
# Add MAKE_WEBHOOK_URL to the app's Secrets. Note the address is then visible in the page source.
try:
    hook = st.secrets["MAKE_WEBHOOK_URL"]
except Exception:
    hook = ""
if hook:
    html = html.replace(
        'const NOTIFY="/api/notify",DIRECT=false',
        f"const NOTIFY={json.dumps(hook)},DIRECT=true",
    )

components.html(html, height=1700, scrolling=True)

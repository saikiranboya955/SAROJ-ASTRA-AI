from datetime import datetime, timezone, timedelta

# Authoritative SarojAstra AI Project Metadata
PROJECT_NAME: str = "SarojAstra AI"
PROJECT_FOUNDER: str = "Sai Kiran Boya"
PROJECT_DESCRIPTION: str = "Advanced Intelligent AI Platform, Real-Time Cloud Reasoning Co-pilot & Knowledge Studio"
PROJECT_VERSION: str = "0.1.0"
PROJECT_OWNER: str = "Sai Kiran Boya"
PRIMARY_LOCATION: str = "Hyderabad, Telangana, India"
PRIMARY_TIMEZONE_NAME: str = "India Standard Time (IST, UTC+05:30)"

# Authoritative Founder Biography & Background
FOUNDER_DETAILS = {
    "name": "Sai Kiran Boya",
    "location": "Hyderabad, Telangana, India",
    "background": "Technology Innovator & Software Engineer from Telangana, India",
    "name_origin": (
        "The name 'SarojAstra' embodies deep purpose and capability: 'Saroj' is inspired by Sarojamma, "
        "the founder's mother, while 'Astra' represents power, capability, and purposeful technology."
    ),
}

IST_TIMEZONE = timezone(timedelta(hours=5, minutes=30))


def get_current_ist_datetime() -> datetime:
    """Return the exact current datetime in India Standard Time (IST, UTC+05:30)."""
    return datetime.now(IST_TIMEZONE)


def get_current_ist_time_str() -> str:
    """Return human-readable formatted current date and time in Hyderabad, Telangana, India."""
    now = get_current_ist_datetime()
    return now.strftime("%A, %B %d, %Y at %I:%M:%S %p (Hyderabad, Telangana, India)")


def get_current_ist_date_str() -> str:
    """Return formatted current date string in Hyderabad, Telangana, India."""
    now = get_current_ist_datetime()
    return now.strftime("%A, %B %d, %Y")


def get_current_ist_time_only_str() -> str:
    """Return formatted current time string in Hyderabad, Telangana, India."""
    now = get_current_ist_datetime()
    return now.strftime("%I:%M:%S %p")



def get_founder_summary(detailed: bool = False) -> str:
    """Return an authoritative, respectful summary of the founder and project origin."""
    if not detailed:
        return (
            f"**{PROJECT_FOUNDER}** is the founder and creator of **{PROJECT_NAME}**.\n\n"
            f"The name **SarojAstra** carries profound meaning: **'Saroj'** is inspired by Sarojamma, the founder's mother, "
            f"while **'Astra'** represents power, capability, and purpose. SarojAstra AI is engineered as an advanced "
            f"hybrid AI platform providing intelligent reasoning, workspace productivity, and agentic workflows."
        )
    return (
        f"### About the Founder & Origin of {PROJECT_NAME}\n\n"
        f"- **Founder**: {PROJECT_FOUNDER}\n"
        f"- **Location**: {FOUNDER_DETAILS['location']}\n"
        f"- **Engineering Vision**: Built from Hyderabad, Telangana, India to provide state-of-the-art AI capabilities combining high-speed cloud intelligence and private local AI.\n\n"
        f"**Meaning of the Name SarojAstra**:\n"
        f"{FOUNDER_DETAILS['name_origin']}"
    )


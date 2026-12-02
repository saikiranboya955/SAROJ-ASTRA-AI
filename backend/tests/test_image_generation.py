import base64
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from app.ai.cloud_provider import CloudAIProvider


VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    + b"\x00" * 300
)


def _fake_settings(tmp_path: Path, **overrides):
    defaults = dict(
        generated_assets_dir=tmp_path,
        openai_api_key="",
        image_gen_api_key="",
        together_api_key="",
        effective_gemini_key="",
        image_gen_provider="auto",
        image_gen_model="gpt-image-2.5-flare",
    )
    defaults.update(overrides)
    return SimpleNamespace(**defaults)


def test_image_gen_missing_all_keys_returns_truthful_config_error(tmp_path):
    provider = CloudAIProvider()
    with patch("app.ai.cloud_provider.get_settings", return_value=_fake_settings(tmp_path)):
        res = provider.generate_image("A sunlit architecture studio")

    assert res["success"] is False
    assert res["image_url"] is None
    assert res["error_category"] == "missing_configuration"
    assert "OPENAI_API_KEY" in res["error"]


def test_image_gen_gemini_quota_zero_not_retried_and_falls_back_to_openai(tmp_path):
    provider = CloudAIProvider()
    b64_png = base64.b64encode(VALID_PNG_BYTES).decode("ascii")

    gemini_429 = MagicMock()
    gemini_429.status_code = 429
    gemini_429.text = '{"error":{"code":429,"message":"Quota exceeded for metric: limit: 0"}}'

    openai_200 = MagicMock()
    openai_200.status_code = 200
    openai_200.json.return_value = {"data": [{"b64_json": b64_png, "revised_prompt": "Refined studio scene"}]}

    settings = _fake_settings(
        tmp_path,
        effective_gemini_key="dummy-gemini-key-zero-quota",
        openai_api_key="dummy-openai-key-test",
        image_gen_provider="gemini",
    )

    called_urls: list[str] = []
    openai_payloads: list[dict] = []

    def fake_post(url, headers=None, json=None):
        called_urls.append(url)
        if "openai.com" in url:
            openai_payloads.append(json)
            return openai_200
        return gemini_429

    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.post.side_effect = fake_post

    with patch("app.ai.cloud_provider.get_settings", return_value=settings), patch(
        "app.ai.cloud_provider.httpx.Client", return_value=mock_client
    ):
        res = provider.generate_image("A sleek aluminum laptop on cedar desk", size="1536x1024")

    assert res["success"] is True
    assert res["provider_used"] == "openai"
    assert res["model_used"] == "gpt-image-2.5-flare"
    assert res["image_url"].startswith("http://localhost:8000/assets/generated/")
    assert len(list(tmp_path.glob("*.png"))) == 1
    assert any("openai.com/v1/images/generations" in u for u in called_urls)
    # Verify GPT Image payload NEVER sends deprecated response_format and uses gpt-image-2.5-flare
    assert openai_payloads[0]["model"] == "gpt-image-2.5-flare"
    assert openai_payloads[0]["size"] == "1536x1024"
    assert "response_format" not in openai_payloads[0]

    # Second call with same zero-quota Gemini key does not hammer Gemini endpoint again
    gemini_calls_before = sum(1 for u in called_urls if "generativelanguage.googleapis.com" in u)
    assert gemini_calls_before == 1
    with patch("app.ai.cloud_provider.get_settings", return_value=settings), patch(
        "app.ai.cloud_provider.httpx.Client", return_value=mock_client
    ):
        res2 = provider.generate_image("Another desk scene", size="1024x1536")
    assert res2["success"] is True
    gemini_calls_after = sum(1 for u in called_urls if "generativelanguage.googleapis.com" in u)
    assert gemini_calls_after == 1


def test_image_gen_gemini_working_returns_real_png_asset(tmp_path):
    provider = CloudAIProvider()
    b64_png = base64.b64encode(VALID_PNG_BYTES).decode("ascii")

    gemini_200 = MagicMock()
    gemini_200.status_code = 200
    gemini_200.json.return_value = {
        "candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": b64_png}}]}}]
    }

    settings = _fake_settings(tmp_path, effective_gemini_key="dummy-gemini-working-key", image_gen_provider="gemini")
    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.post.return_value = gemini_200

    with patch("app.ai.cloud_provider.get_settings", return_value=settings), patch(
        "app.ai.cloud_provider.httpx.Client", return_value=mock_client
    ):
        res = provider.generate_image("Ceramic coffee cup in morning sun", size="1024x1024", bypass_quota_cache=True)

    assert res["success"] is True
    assert res["provider_used"] == "gemini"
    assert res["model_used"] == "gemini-2.5-flash-image"
    saved = list(tmp_path.glob("*.png"))
    assert len(saved) == 1
    assert saved[0].read_bytes().startswith(b"\x89PNG\r\n\x1a\n")


def test_image_gen_invalid_api_key_classified(tmp_path):
    provider = CloudAIProvider()
    openai_401 = MagicMock()
    openai_401.status_code = 401
    openai_401.text = '{"error":{"code":"invalid_api_key","message":"Incorrect API key provided"}}'

    settings = _fake_settings(tmp_path, openai_api_key="dummy-openai-invalid-key")
    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.post.return_value = openai_401

    with patch("app.ai.cloud_provider.get_settings", return_value=settings), patch(
        "app.ai.cloud_provider.httpx.Client", return_value=mock_client
    ):
        res = provider.generate_image("Test prompt", preferred_model="gpt-image-2.5-sunburst")

    assert res["success"] is False
    assert res["image_url"] is None
    assert res["error_category"] == "invalid_api_key"
    assert "HTTP 401" in res["error"]


def test_image_gen_endpoint_returns_structured_429_when_gemini_quota_zero(client, tmp_path):
    gemini_429 = MagicMock()
    gemini_429.status_code = 429
    gemini_429.text = '{"error":{"code":429,"message":"exceeded your current quota, limit: 0"}}'
    settings = _fake_settings(tmp_path, effective_gemini_key="dummy-gemini-endpoint-zero", image_gen_provider="gemini")

    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.post.return_value = gemini_429

    with patch("app.ai.cloud_provider.get_settings", return_value=settings), patch(
        "app.ai.cloud_provider.httpx.Client", return_value=mock_client
    ):
        res = client.post("/api/v1/ai/generate-image", json={"prompt": "Minimal desk", "size": "1024x1024"})

    assert res.status_code == 429
    body = res.json()
    assert body["error_category"] == "quota_exhausted"
    assert "OPENAI_API_KEY" in body["detail"]


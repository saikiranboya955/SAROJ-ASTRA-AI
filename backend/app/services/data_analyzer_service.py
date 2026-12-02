import csv
import io
import json
import math
import re
from datetime import datetime
from typing import Any

from app.services.ai_service import ai_service


def _infer_type(values: list[str]) -> str:
    """Accurately infer the underlying data type of a column from non-empty string values."""
    non_empty = [v.strip() for v in values if v.strip()]
    if not non_empty:
        return "string"

    is_int = True
    is_float = True
    is_bool = True
    is_date = True

    date_patterns = [
        r'^\d{4}-\d{2}-\d{2}$',
        r'^\d{4}/\d{2}/\d{2}$',
        r'^\d{2}/\d{2}/\d{4}$',
        r'^\d{2}-\d{2}-\d{4}$',
        r'^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}',
    ]

    for val in non_empty:
        # Check boolean
        if val.lower() not in ("true", "false", "1", "0", "yes", "no", "t", "f"):
            is_bool = False

        # Check integer
        try:
            int(val)
        except ValueError:
            is_int = False

        # Check float
        try:
            float(val)
        except ValueError:
            is_float = False

        # Check date
        if not any(re.match(p, val) for p in date_patterns):
            is_date = False

    if is_bool and len(non_empty) > 1 and not is_int:
        return "boolean"
    if is_int:
        return "integer"
    if is_float:
        return "float"
    if is_date:
        return "datetime"
    
    unique_ratio = len(set(non_empty)) / len(non_empty)
    if unique_ratio < 0.25 and len(non_empty) >= 8:
        return "categorical"

    return "string"


def _format_size(size_bytes: int) -> str:
    """Format bytes to human-readable size string."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.2f} MB"


class DataAnalyzerService:
    """Comprehensive service for deterministic dataset inspection, statistical profiling, data cleaning, and grounded Q&A."""

    def parse_tabular_data(
        self, content_bytes_or_str: str | bytes, filename: str = "data.csv"
    ) -> tuple[list[str], list[list[str]], int]:
        if isinstance(content_bytes_or_str, bytes):
            raw_bytes = content_bytes_or_str
        else:
            raw_bytes = content_bytes_or_str.encode("utf-8", errors="ignore")

        filesize = len(raw_bytes)

        # 1. Parse XLSX format
        if filename.lower().endswith(".xlsx"):
            try:
                import zipfile
                import xml.etree.ElementTree as ET

                with zipfile.ZipFile(io.BytesIO(raw_bytes)) as z:
                    shared_strings = []
                    if "xl/sharedStrings.xml" in z.namelist():
                        tree = ET.fromstring(z.read("xl/sharedStrings.xml"))
                        for si in tree.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si"):
                            t = si.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                            shared_strings.append(t.text if t is not None and t.text else "")

                    sheet_name = "xl/worksheets/sheet1.xml"
                    if sheet_name in z.namelist():
                        sheet_tree = ET.fromstring(z.read(sheet_name))
                        sheet_rows: list[list[str]] = []
                        sheet_data = sheet_tree.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheetData")
                        if sheet_data is not None:
                            for row in sheet_data.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row"):
                                current_row: list[str] = []
                                for c in row.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c"):
                                    c_type = c.get("t")
                                    v = c.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v")
                                    val_str = ""
                                    if v is not None and v.text:
                                        if c_type == "s":
                                            idx = int(v.text)
                                            val_str = shared_strings[idx] if idx < len(shared_strings) else ""
                                        else:
                                            val_str = v.text
                                    current_row.append(val_str)
                                if current_row:
                                    sheet_rows.append(current_row)

                        if sheet_rows:
                            headers = [h.strip() if h else f"Column_{i+1}" for i, h in enumerate(sheet_rows[0])]
                            rows = sheet_rows[1:]
                            return headers, rows, filesize
            except Exception:
                pass

        content = raw_bytes.decode("utf-8", errors="ignore").strip()
        if not content:
            raise ValueError("Dataset is empty.")

        # 2. Parse JSON format
        if filename.lower().endswith(".json") or content.startswith("[") or content.startswith("{"):
            try:
                data = json.loads(content)
                if isinstance(data, dict):
                    for val in data.values():
                        if isinstance(val, list) and val and isinstance(val[0], dict):
                            data = val
                            break
                    if isinstance(data, dict):
                        data = [data]
                if isinstance(data, list) and data and isinstance(data[0], dict):
                    headers = list(data[0].keys())
                    rows = [[str(row.get(h, "")) for h in headers] for row in data]
                    return headers, rows, filesize
            except Exception:
                pass

        # 3. Parse CSV / TSV / Delimited format
        try:
            sample = content[:4096]
            candidates = [",", "\t", ";", "|"]
            counts = {c: sample.count(c) for c in candidates}
            delimiter = max(counts, key=counts.get) if any(counts.values()) else ","

            reader = csv.reader(io.StringIO(content), delimiter=delimiter)
            all_rows = [row for row in reader if any(cell.strip() for cell in row)]
            if not all_rows:
                raise ValueError("No valid data rows found in dataset.")
            headers = [h.strip() if h.strip() else f"Col_{i+1}" for i, h in enumerate(all_rows[0])]
            rows = all_rows[1:]
            return headers, rows, filesize
        except Exception as exc:
            raise ValueError(f"Could not parse dataset: {exc}")

    def analyze_dataset(
        self, content_bytes_or_str: str | bytes, filename: str = "data.csv"
    ) -> dict[str, Any]:
        headers, rows, filesize = self.parse_tabular_data(content_bytes_or_str, filename)
        row_count = len(rows)
        column_count = len(headers)

        if row_count == 0:
            return {
                "filename": filename,
                "file_type": filename.split(".")[-1].upper() if "." in filename else "CSV",
                "filesize_bytes": filesize,
                "filesize_formatted": _format_size(filesize),
                "row_count": 0,
                "column_count": column_count,
                "headers": headers,
                "columns_analysis": {},
                "correlations": {},
                "duplicate_rows": 0,
                "duplicate_pct": 0.0,
                "completeness_pct": 0.0,
                "sample_rows": [],
                "data_quality_issues": ["Dataset contains header row but zero data records."],
                "natural_language_insights": ["Dataset is empty of data rows."],
                "structured_report": "Dataset contains headers but zero data rows.",
            }

        # Normalize and align rows
        cleaned_rows: list[list[str]] = []
        for r in rows:
            if len(r) < column_count:
                r = r + [""] * (column_count - len(r))
            else:
                r = r[:column_count]
            cleaned_rows.append(r)

        # Check duplicate rows
        row_tuples = [tuple(r) for r in cleaned_rows]
        duplicate_rows = len(row_tuples) - len(set(row_tuples))
        duplicate_pct = round((duplicate_rows / row_count) * 100, 2)

        # Column-by-column statistics
        columns_analysis: dict[str, Any] = {}
        cols_data = {h: [cleaned_rows[i][col_idx] for i in range(row_count)] for col_idx, h in enumerate(headers)}
        data_quality_issues = []
        numeric_series: dict[str, list[float]] = {}
        insights = []

        if duplicate_rows > 0:
            data_quality_issues.append(f"{duplicate_rows} duplicate rows detected ({duplicate_pct}% of total records).")
            insights.append(f"The dataset has {duplicate_rows} exact duplicate rows that can be removed for cleaner analysis.")

        total_cells = row_count * column_count
        total_missing = 0

        for h in headers:
            vals = cols_data[h]
            inferred_type = _infer_type(vals)
            missing_count = sum(1 for v in vals if not v.strip() or v.strip().lower() in ("null", "none", "nan", "na"))
            non_null_count = row_count - missing_count
            missing_pct = round((missing_count / row_count) * 100, 2)
            total_missing += missing_count

            non_empty_vals = [v.strip() for v in vals if v.strip() and v.strip().lower() not in ("null", "none", "nan", "na")]
            unique_vals = set(non_empty_vals)
            unique_count = len(unique_vals)

            if missing_pct > 25.0:
                data_quality_issues.append(f"Column '{h}' has high missing rate ({missing_pct}% nulls).")
            if unique_count == 1 and row_count > 1:
                data_quality_issues.append(f"Column '{h}' has zero variance (all values are identical: '{list(unique_vals)[0]}').")

            col_info: dict[str, Any] = {
                "name": h,
                "type": inferred_type,
                "count": row_count,
                "non_null_count": non_null_count,
                "null_count": missing_count,
                "null_pct": missing_pct,
                "unique_count": unique_count,
                "is_unique": unique_count == row_count,
            }

            if inferred_type in ("integer", "float"):
                num_vals = []
                for v in non_empty_vals:
                    try:
                        num_vals.append(float(v))
                    except ValueError:
                        pass

                if num_vals:
                    num_vals.sort()
                    n = len(num_vals)
                    mean_val = sum(num_vals) / n
                    median_val = num_vals[n // 2] if n % 2 != 0 else (num_vals[n // 2 - 1] + num_vals[n // 2]) / 2
                    min_val = num_vals[0]
                    max_val = num_vals[-1]
                    sum_val = sum(num_vals)
                    variance = sum((x - mean_val) ** 2 for x in num_vals) / n if n > 1 else 0.0
                    std_dev = math.sqrt(variance)

                    # Interquartile Range (IQR) & Outliers
                    q1 = num_vals[int(n * 0.25)]
                    q3 = num_vals[int(n * 0.75)]
                    iqr = q3 - q1
                    lower_bound = q1 - 1.5 * iqr
                    upper_bound = q3 + 1.5 * iqr
                    outliers = [x for x in num_vals if x < lower_bound or x > upper_bound]

                    col_info["stats"] = {
                        "count": n,
                        "min": round(min_val, 2),
                        "max": round(max_val, 2),
                        "mean": round(mean_val, 2),
                        "median": round(median_val, 2),
                        "sum": round(sum_val, 2),
                        "std_dev": round(std_dev, 2),
                        "variance": round(variance, 2),
                        "q1": round(q1, 2),
                        "q3": round(q3, 2),
                        "iqr": round(iqr, 2),
                        "lower_bound": round(lower_bound, 2),
                        "upper_bound": round(upper_bound, 2),
                        "outliers_count": len(outliers),
                        "outliers_sample": [round(o, 2) for o in outliers[:8]],
                    }
                    numeric_series[h] = [float(v) if (v.strip() and v.strip().replace('.','',1).isdigit()) else mean_val for v in vals]

                    if len(outliers) > 0:
                        insights.append(
                            f"Column '{h}' has a median of {round(median_val, 2)} with {len(outliers)} statistical outlier(s) outside the range [{round(lower_bound, 2)}, {round(upper_bound, 2)}]."
                        )
                    else:
                        insights.append(f"Column '{h}' ranges from {round(min_val, 2)} to {round(max_val, 2)} with an average of {round(mean_val, 2)}.")

            elif inferred_type == "datetime":
                # Date analysis
                parsed_dates = []
                for v in non_empty_vals:
                    try:
                        clean_d = v[:10].replace("/", "-")
                        parsed_dates.append(datetime.strptime(clean_d, "%Y-%m-%d"))
                    except Exception:
                        pass
                if parsed_dates:
                    parsed_dates.sort()
                    min_d = parsed_dates[0]
                    max_d = parsed_dates[-1]
                    span_days = (max_d - min_d).days
                    col_info["date_stats"] = {
                        "min_date": min_d.strftime("%Y-%m-%d"),
                        "max_date": max_d.strftime("%Y-%m-%d"),
                        "span_days": span_days,
                    }
                    insights.append(f"Temporal column '{h}' covers a timeline from {min_d.strftime('%b %d, %Y')} to {max_d.strftime('%b %d, %Y')} ({span_days} days).")
            else:
                # Categorical frequency distribution
                freq: dict[str, int] = {}
                for v in non_empty_vals:
                    freq[v] = freq.get(v, 0) + 1
                sorted_freq = sorted(freq.items(), key=lambda x: x[1], reverse=True)
                top_values = [{"value": k, "count": cnt, "percentage": round((cnt / row_count) * 100, 1)} for k, cnt in sorted_freq[:5]]
                rare_values = [{"value": k, "count": cnt} for k, cnt in sorted_freq if cnt == 1][:5]
                col_info["top_values"] = top_values
                col_info["rare_values"] = rare_values

                if top_values:
                    top_item = top_values[0]
                    insights.append(f"In column '{h}', '{top_item['value']}' is the most prominent category representing {top_item['percentage']}% of records.")

            columns_analysis[h] = col_info

        # Pairwise Pearson Correlations between numeric columns
        correlations: dict[str, dict[str, float]] = {}
        num_col_names = list(numeric_series.keys())
        if len(num_col_names) >= 2:
            for i, col1 in enumerate(num_col_names):
                correlations[col1] = {}
                for j, col2 in enumerate(num_col_names):
                    if i == j:
                        correlations[col1][col2] = 1.0
                    else:
                        s1 = numeric_series[col1]
                        s2 = numeric_series[col2]
                        n = len(s1)
                        if n > 1:
                            m1 = sum(s1) / n
                            m2 = sum(s2) / n
                            cov = sum((s1[k] - m1) * (s2[k] - m2) for k in range(n))
                            var1 = sum((s1[k] - m1) ** 2 for k in range(n))
                            var2 = sum((s2[k] - m2) ** 2 for k in range(n))
                            denom = math.sqrt(var1 * var2)
                            corr = round(cov / denom, 3) if denom != 0 else 0.0
                            correlations[col1][col2] = corr
                            if i < j and abs(corr) >= 0.65:
                                rel_type = "positive" if corr > 0 else "inverse"
                                insights.append(f"Strong {rel_type} linear correlation ({corr}) detected between '{col1}' and '{col2}'.")

        completeness_pct = round((1 - (total_missing / total_cells)) * 100, 2) if total_cells > 0 else 100.0

        # Build clean structured report
        report_lines = [
            f"# Comprehensive Statistical Profile: {filename}",
            "",
            "## 1. Dataset Dimensions & Quality Metrics",
            f"- **Records (Rows)**: {row_count:,}",
            f"- **Features (Columns)**: {column_count}",
            f"- **File Size**: {_format_size(filesize)}",
            f"- **Duplicate Rows**: {duplicate_rows} ({duplicate_pct}%)",
            f"- **Data Completeness**: {completeness_pct}% ({total_cells - total_missing:,} / {total_cells:,} non-empty values)",
            "",
            "## 2. Feature Schema & Summary Statistics",
            "| Column Name | Inferred Type | Non-Null | Missing (%) | Summary / Key Metrics | Outliers |",
            "| :--- | :--- | :--- | :--- | :--- | :--- |",
        ]

        for h, c in columns_analysis.items():
            summary_str = "-"
            outlier_str = "-"
            if "stats" in c:
                st = c["stats"]
                summary_str = f"Mean: {st['mean']}, Med: {st['median']}, Range: [{st['min']}, {st['max']}]"
                outlier_str = f"{st['outliers_count']} detected"
            elif "date_stats" in c:
                dst = c["date_stats"]
                summary_str = f"Span: {dst['min_date']} to {dst['max_date']} ({dst['span_days']} days)"
            elif "top_values" in c and c["top_values"]:
                top = c["top_values"][0]
                summary_str = f"Top: '{top['value']}' ({top['count']} occurrences, {top['percentage']}%)"

            report_lines.append(
                f"| `{h}` | **{c['type'].upper()}** | {c['non_null_count']} | {c['null_count']} ({c['null_pct']}%) | {summary_str} | {outlier_str} |"
            )

        if insights:
            report_lines.extend([
                "",
                "## 3. Natural Language Insights",
            ])
            for ins in insights:
                report_lines.append(f"- {ins}")

        if data_quality_issues:
            report_lines.extend([
                "",
                "## 4. Quality & Anomaly Notices",
            ])
            for issue in data_quality_issues:
                report_lines.append(f"- {issue}")

        return {
            "filename": filename,
            "file_type": filename.split(".")[-1].upper() if "." in filename else "CSV",
            "filesize_bytes": filesize,
            "filesize_formatted": _format_size(filesize),
            "row_count": row_count,
            "column_count": column_count,
            "headers": headers,
            "columns_analysis": columns_analysis,
            "correlations": correlations,
            "duplicate_rows": duplicate_rows,
            "duplicate_pct": duplicate_pct,
            "completeness_pct": completeness_pct,
            "sample_rows": cleaned_rows[:100],  # up to 100 preview rows
            "data_quality_issues": data_quality_issues,
            "natural_language_insights": insights,
            "structured_report": "\n".join(report_lines),
        }

    def clean_dataset(
        self,
        content_bytes_or_str: str | bytes,
        filename: str = "data.csv",
        operations: dict | None = None,
    ) -> dict[str, Any]:
        """Performs deterministic dataset cleaning: duplicate removal, missing value imputation, outlier clipping/dropping."""
        headers, rows, _ = self.parse_tabular_data(content_bytes_or_str, filename)
        col_count = len(headers)
        initial_row_count = len(rows)

        ops = operations or {}
        remove_dupes = ops.get("remove_duplicates", True)
        missing_strat = ops.get("missing_strategy", "impute_median")  # 'drop_rows' | 'impute_mean' | 'impute_median' | 'impute_mode' | 'keep'
        outlier_strat = ops.get("outlier_strategy", "clip_iqr")  # 'clip_iqr' | 'drop_rows' | 'keep'
        normalize_ws = ops.get("normalize_whitespace", True)

        cleaned_rows = []
        for r in rows:
            row_vals = [c.strip() if normalize_ws else c for c in r]
            if len(row_vals) < col_count:
                row_vals += [""] * (col_count - len(row_vals))
            cleaned_rows.append(row_vals[:col_count])

        log: list[str] = []

        # 1. Remove duplicate rows
        if remove_dupes:
            seen = set()
            deduped = []
            for r in cleaned_rows:
                t = tuple(r)
                if t not in seen:
                    seen.add(t)
                    deduped.append(r)
            dupes_removed = len(cleaned_rows) - len(deduped)
            if dupes_removed > 0:
                log.append(f"Removed {dupes_removed} duplicate row(s).")
            cleaned_rows = deduped

        # 2. Analyze columns for imputation and outlier bounds
        cols_data = {h: [cleaned_rows[i][col_idx] for i in range(len(cleaned_rows))] for col_idx, h in enumerate(headers)}
        col_types = {h: _infer_type(cols_data[h]) for h in headers}

        col_medians = {}
        col_means = {}
        col_modes = {}
        col_iqr_bounds = {}

        for h in headers:
            vals = cols_data[h]
            non_empty = [v for v in vals if v and v.lower() not in ("null", "none", "nan", "na")]
            c_type = col_types[h]

            if c_type in ("integer", "float"):
                num_vals = []
                for v in non_empty:
                    try:
                        num_vals.append(float(v))
                    except ValueError:
                        pass
                if num_vals:
                    num_vals.sort()
                    n = len(num_vals)
                    mean_v = sum(num_vals) / n
                    med_v = num_vals[n // 2]
                    col_means[h] = mean_v
                    col_medians[h] = med_v

                    q1 = num_vals[int(n * 0.25)]
                    q3 = num_vals[int(n * 0.75)]
                    iqr = q3 - q1
                    col_iqr_bounds[h] = (q1 - 1.5 * iqr, q3 + 1.5 * iqr)

            if non_empty:
                freq = {}
                for v in non_empty:
                    freq[v] = freq.get(v, 0) + 1
                col_modes[h] = max(freq, key=freq.get)

        # 3. Handle missing values
        if missing_strat == "drop_rows":
            before = len(cleaned_rows)
            cleaned_rows = [
                r for r in cleaned_rows
                if all(c.strip() and c.strip().lower() not in ("null", "none", "nan", "na") for c in r)
            ]
            dropped = before - len(cleaned_rows)
            if dropped > 0:
                log.append(f"Dropped {dropped} row(s) containing missing values.")
        elif missing_strat in ("impute_median", "impute_mean", "impute_mode"):
            imputed_count = 0
            for r in cleaned_rows:
                for col_idx, h in enumerate(headers):
                    val = r[col_idx].strip()
                    if not val or val.lower() in ("null", "none", "nan", "na"):
                        c_type = col_types[h]
                        if c_type in ("integer", "float"):
                            fill_val = col_medians.get(h, 0.0) if missing_strat == "impute_median" else col_means.get(h, 0.0)
                            r[col_idx] = str(round(fill_val, 2) if c_type == "float" else int(fill_val))
                        else:
                            r[col_idx] = col_modes.get(h, "Unknown")
                        imputed_count += 1
            if imputed_count > 0:
                log.append(f"Imputed {imputed_count} missing value(s) using strategy: {missing_strat.replace('impute_', '')}.")

        # 4. Handle outliers
        if outlier_strat == "clip_iqr":
            clipped_count = 0
            for r in cleaned_rows:
                for col_idx, h in enumerate(headers):
                    if h in col_iqr_bounds:
                        lower_b, upper_b = col_iqr_bounds[h]
                        try:
                            v = float(r[col_idx])
                            if v < lower_b:
                                r[col_idx] = str(round(lower_b, 2))
                                clipped_count += 1
                            elif v > upper_b:
                                r[col_idx] = str(round(upper_b, 2))
                                clipped_count += 1
                        except ValueError:
                            pass
            if clipped_count > 0:
                log.append(f"Clipped {clipped_count} outlier value(s) to IQR bounds.")
        elif outlier_strat == "drop_rows":
            before = len(cleaned_rows)
            valid_rows = []
            for r in cleaned_rows:
                is_outlier = False
                for col_idx, h in enumerate(headers):
                    if h in col_iqr_bounds:
                        lower_b, upper_b = col_iqr_bounds[h]
                        try:
                            v = float(r[col_idx])
                            if v < lower_b or v > upper_b:
                                is_outlier = True
                                break
                        except ValueError:
                            pass
                if not is_outlier:
                    valid_rows.append(r)
            dropped = before - len(valid_rows)
            if dropped > 0:
                log.append(f"Dropped {dropped} row(s) containing statistical outliers.")
            cleaned_rows = valid_rows

        # Format output CSV string
        csv_buffer = io.StringIO()
        writer = csv.writer(csv_buffer)
        writer.writerow(headers)
        writer.writerows(cleaned_rows)
        cleaned_csv_content = csv_buffer.getvalue()

        # Format output JSON string
        cleaned_json_data = [dict(zip(headers, r)) for r in cleaned_rows]
        cleaned_json_content = json.dumps(cleaned_json_data, indent=2)

        return {
            "filename": f"cleaned_{filename}",
            "initial_rows": initial_row_count,
            "cleaned_rows_count": len(cleaned_rows),
            "columns_count": col_count,
            "headers": headers,
            "cleaned_sample": cleaned_rows[:100],
            "log": log or ["Dataset verified clean — zero modifications required."],
            "cleaned_csv": cleaned_csv_content,
            "cleaned_json": cleaned_json_content,
        }

    def ask_dataset_question(
        self, content_bytes_or_str: str | bytes, filename: str, question: str
    ) -> dict[str, Any]:
        """Answers dataset questions using deterministic Python calculations for statistical queries."""
        analysis = self.analyze_dataset(content_bytes_or_str, filename)
        col_analysis = analysis["columns_analysis"]
        q_lower = question.lower().strip()

        # 1. Deterministic Intercept for common statistical questions
        for col_name, c_info in col_analysis.items():
            col_lower = col_name.lower()
            if col_lower in q_lower or (col_lower.replace("_", " ") in q_lower):
                if "stats" in c_info:
                    st = c_info["stats"]
                    if any(k in q_lower for k in ("highest", "maximum", "max", "top value", "greatest")):
                        answer = f"The maximum (highest) value in column **`{col_name}`** is **{st['max']}**."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}
                    if any(k in q_lower for k in ("lowest", "minimum", "min", "smallest")):
                        answer = f"The minimum (lowest) value in column **`{col_name}`** is **{st['min']}**."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}
                    if any(k in q_lower for k in ("average", "mean", "avg")):
                        answer = f"The average (mean) for column **`{col_name}`** is **{st['mean']}** (median: **{st['median']}**, standard deviation: **{st['std_dev']}**)."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}
                    if any(k in q_lower for k in ("median", "middle value")):
                        answer = f"The median value in column **`{col_name}`** is **{st['median']}** (Q1: **{st['q1']}**, Q3: **{st['q3']}**)."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}
                    if any(k in q_lower for k in ("total", "sum", "overall sum")):
                        answer = f"The total sum of column **`{col_name}`** across all records is **{st['sum']:,}**."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}
                    if any(k in q_lower for k in ("outlier", "anomal")):
                        count_out = st["outliers_count"]
                        answer = (
                            f"Column **`{col_name}`** contains **{count_out}** statistical outlier(s) based on 1.5×IQR bounds [{st['lower_bound']}, {st['upper_bound']}]."
                            + (f" Sample outlier values: {st['outliers_sample']}." if count_out > 0 else "")
                        )
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}

                elif "top_values" in c_info and c_info["top_values"]:
                    top = c_info["top_values"][0]
                    if any(k in q_lower for k in ("most", "highest", "frequent", "popular", "top", "mode")):
                        answer = f"The most frequent value in column **`{col_name}`** is **`{top['value']}`** with **{top['count']}** occurrences ({top['percentage']}% of records)."
                        return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}

        if any(k in q_lower for k in ("how many rows", "row count", "number of rows", "total records", "size")):
            answer = f"The dataset contains **{analysis['row_count']:,}** data rows across **{analysis['column_count']}** columns ({analysis['filesize_formatted']})."
            return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}

        if any(k in q_lower for k in ("duplicate", "repeated rows")):
            dupes = analysis["duplicate_rows"]
            answer = f"There are **{dupes}** duplicate rows detected ({analysis['duplicate_pct']}% of records)."
            return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}

        if any(k in q_lower for k in ("missing columns", "missing values", "null values", "empty cells")):
            missing_cols = [f"`{h}`: {c['null_count']} nulls ({c['null_pct']}%)" for h, c in col_analysis.items() if c['null_count'] > 0]
            if not missing_cols:
                answer = "There are **0 missing values** across all columns in this dataset (100% complete)."
            else:
                answer = f"Columns with missing values:\n" + "\n".join(f"- {mc}" for mc in missing_cols)
            return {"question": question, "answer": answer, "row_count": analysis["row_count"], "column_count": analysis["column_count"]}

        # 2. Advanced Grounded AI Response
        cols_summary = []
        for h, c in col_analysis.items():
            if "stats" in c:
                cols_summary.append(f"Column '{h}' (Numeric): {c['stats']}")
            elif "date_stats" in c:
                cols_summary.append(f"Column '{h}' (Date): {c['date_stats']}")
            elif "top_values" in c:
                cols_summary.append(f"Column '{h}' (Categorical): top values = {c['top_values']}")

        context = f"""DATASET NAME: {filename}
TOTAL ROWS: {analysis['row_count']}
TOTAL COLUMNS: {analysis['column_count']}
DUPLICATES: {analysis['duplicate_rows']} ({analysis['duplicate_pct']}%)
COMPLETENESS: {analysis['completeness_pct']}%

CALCULATED METRICS:
{chr(10).join(cols_summary)}

SAMPLE ROWS:
{json.dumps(analysis['sample_rows'][:5])}"""

        prompt = f"""You are an Expert Data Scientist and Computational Reasoning Specialist.
{context}

USER QUESTION:
{question}

Answer the user's question with precise factual accuracy based ONLY on the calculated statistics and sample dataset overview above. State the computed figures, bounds, and column names directly."""

        res = ai_service.generate_chat([], prompt)
        answer = res.content or f"Statistical analysis complete for question: {question}"

        return {
            "question": question,
            "answer": answer,
            "row_count": analysis["row_count"],
            "column_count": analysis["column_count"],
        }


data_analyzer_service = DataAnalyzerService()


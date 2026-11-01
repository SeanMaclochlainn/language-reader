import subprocess
import sys
from pathlib import Path
from shutil import copy2, copytree
from zipfile import ZipFile


def test_wheel_contains_runtime_package_data(tmp_path: Path) -> None:
    """When the backend wheel is built, it contains all runtime package data."""
    package_root = Path(__file__).parents[1]
    copied_package_root = tmp_path / "backend"
    copytree(package_root / "src", copied_package_root / "src")
    copy2(package_root / "pyproject.toml", copied_package_root)
    copy2(package_root / "setup.py", copied_package_root)

    subprocess.run(
        [
            sys.executable,
            "-m",
            "pip",
            "wheel",
            "--no-deps",
            "--no-build-isolation",
            "--wheel-dir",
            str(tmp_path / "wheel"),
            str(copied_package_root),
        ],
        check=True,
        capture_output=True,
    )

    source_root = package_root / "src"
    required_files = {
        "language_reader/core/prompts.json",
        "language_reader/core/sample_document.txt",
    }
    for directory in (
        source_root / "language_reader/core/fixtures",
        source_root / "language_reader/site/static",
        source_root / "language_reader/site/templates",
    ):
        required_files.update(
            path.relative_to(source_root).as_posix()
            for path in directory.rglob("*")
            if path.is_file()
        )

    [wheel_path] = (tmp_path / "wheel").glob("*.whl")
    with ZipFile(wheel_path) as wheel:
        assert required_files <= set(wheel.namelist())

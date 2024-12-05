from setuptools import find_packages, setup

setup(
    name="language_reader",
    version="0.1",
    packages=find_packages(where="src"),
    package_dir={"": "src"},
    include_package_data=True,
)

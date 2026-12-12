#!/bin/sh
# Downloads the 3D models the cinema3d kits need (kept out of git: large binaries).
set -e
cd "$(dirname "$0")/../engine/web/assets/models"
# NASA Roman Space Telescope, NASA 3D Resources (https://science.nasa.gov/3d-resources/nancy-grace-roman-space-telescope/)
[ -f roman.stl ] || curl -L -o roman.stl "https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/printable/nancy-grace-roman-space-telescope/Nancy%20Grace%20Roman%20Space%20Telescope.stl"
ls -lh *.stl

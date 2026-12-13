#!/bin/sh
# Holt die Bibliotheken, die index.html vom CDN lädt, einmal über npm nach /tmp/cdn
# (die Tests leiten cdn.jsdelivr.net dorthin um; ohne Netz zum CDN laufen sie so trotzdem).
set -e
for p in three@0.170.0 fflate@0.8.2 jspdf@2.5.2 pdfjs-dist@4.10.38 svg2pdf.js@2.2.4 web-ifc@0.0.81 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.8.3 xlsx@0.18.5; do
for p in three@0.170.0 fflate@0.8.2 jspdf@2.5.2 pdfjs-dist@4.10.38 svg2pdf.js@2.2.4 web-ifc@0.0.81 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.8.3 @mlightcad/libredwg-web@0.9.11; do
  d=/tmp/cdn/$p; [ -d "$d/package" ] && continue
  mkdir -p "$d" && (cd "$d" && npm pack -q "$p" >/dev/null && tar xzf *.tgz && rm -f *.tgz)
done
mkdir -p /tmp/three && [ -e /tmp/three/package ] || ln -s /tmp/cdn/three@0.170.0/package /tmp/three/package
echo ok

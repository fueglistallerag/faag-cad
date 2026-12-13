# CAD-Probe E0 (Web-CAD, Konzept 12./13.12.2026)

Nur Probe, nicht Teil der Anwendung. Liest ein Revit-IFC, baut daraus ein
einfaches Modell (Wände mit Schichten, Fenster, Türen) und zeichnet einen
Grundriss 1:100 / 1:50 mit Schichten, Räumen aus den Wänden, SIA-416-Flächen,
Beschriftung und DXF (LV95, Layer je Material).

    pip install ifcopenshell ezdxf shapely
    python ifc_lesen.py projekt.ifc            # schreibt modell.json
    python grundriss.py "(H B) 01 Obergeschoss" 50 og.svg   # + og.json, og.dxf

Pfade sind in der Probe noch fest (/tmp/e0/modell.json).

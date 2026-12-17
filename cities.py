"""Search locations covering the Netherlands.

Google Maps returns at most ~120 results per search, so we search city by city
and de-duplicate afterwards. The list covers all 12 provincial capitals, every
municipality > ~40k inhabitants, and a spread of smaller towns so rural areas
are covered too. Add or remove places freely.
"""

CITIES = [
    # Noord-Holland
    "Amsterdam", "Haarlem", "Zaandam", "Hoofddorp", "Amstelveen", "Hilversum",
    "Alkmaar", "Purmerend", "Hoorn", "Den Helder", "Heerhugowaard", "Velsen",
    "Bussum", "Heemstede", "Bloemendaal", "Castricum", "Enkhuizen", "Weesp",
    "Uithoorn", "Aalsmeer", "Diemen", "Edam", "Schagen", "Bergen NH",
    "Laren NH", "Huizen", "Zandvoort", "Badhoevedorp", "Heiloo", "Medemblik",
    # Zuid-Holland
    "Rotterdam", "Den Haag", "Leiden", "Dordrecht", "Zoetermeer", "Delft",
    "Schiedam", "Vlaardingen", "Gouda", "Alphen aan den Rijn", "Rijswijk",
    "Capelle aan den IJssel", "Spijkenisse", "Wassenaar", "Katwijk",
    "Leidschendam", "Voorburg", "Westland", "Naaldwijk", "Pijnacker",
    "Nootdorp", "Ridderkerk", "Barendrecht", "Zwijndrecht", "Gorinchem",
    "Hellevoetsluis", "Noordwijk", "Lisse", "Oegstgeest", "Voorschoten",
    "Waddinxveen", "Krimpen aan den IJssel", "Hendrik-Ido-Ambacht",
    "Papendrecht", "Sliedrecht", "Maassluis", "Rotterdam Kralingen",
    "Rotterdam Hillegersberg", "Den Haag Scheveningen", "Berkel en Rodenrijs",
    # Utrecht
    "Utrecht", "Amersfoort", "Nieuwegein", "Veenendaal", "Zeist", "Houten",
    "IJsselstein", "Woerden", "Soest", "Baarn", "De Bilt", "Bilthoven",
    "Maarssen", "Leusden", "Bunnik", "Driebergen", "Doorn", "Vianen",
    "Mijdrecht", "Breukelen", "Rhenen",
    # Noord-Brabant
    "Eindhoven", "Tilburg", "Breda", "'s-Hertogenbosch", "Helmond", "Oss",
    "Roosendaal", "Bergen op Zoom", "Waalwijk", "Oosterhout", "Veldhoven",
    "Uden", "Veghel", "Boxtel", "Best", "Valkenswaard", "Geldrop", "Vught",
    "Etten-Leur", "Dongen", "Rosmalen", "Oisterwijk", "Nuenen", "Cuijk",
    "Boxmeer", "Deurne", "Waalre", "Son en Breugel", "Drunen", "Heusden",
    "Goirle", "Zundert", "Woensdrecht", "Meierijstad", "Schijndel",
    # Gelderland
    "Arnhem", "Nijmegen", "Apeldoorn", "Ede", "Doetinchem", "Harderwijk",
    "Zutphen", "Tiel", "Wageningen", "Barneveld", "Culemborg", "Zevenaar",
    "Winterswijk", "Nijkerk", "Ermelo", "Putten", "Elburg", "Epe",
    "Velp", "Duiven", "Wijchen", "Groesbeek", "Zaltbommel", "Lochem",
    "Oosterbeek", "Renkum", "Rheden", "Hattem", "Didam", "Lichtenvoorde",
    # Overijssel
    "Zwolle", "Enschede", "Deventer", "Hengelo", "Almelo", "Kampen",
    "Oldenzaal", "Raalte", "Rijssen", "Hardenberg", "Nijverdal", "Haaksbergen",
    "Steenwijk", "Ommen", "Goor", "Losser", "Dalfsen", "Vriezenveen",
    # Flevoland
    "Almere", "Lelystad", "Dronten", "Emmeloord", "Zeewolde", "Urk",
    # Groningen
    "Groningen", "Veendam", "Hoogezand", "Stadskanaal", "Winschoten",
    "Delfzijl", "Haren", "Leek", "Zuidhorn", "Appingedam",
    # Friesland
    "Leeuwarden", "Sneek", "Heerenveen", "Drachten", "Harlingen", "Franeker",
    "Dokkum", "Joure", "Wolvega", "Bolsward", "Burgum",
    # Drenthe
    "Assen", "Emmen", "Hoogeveen", "Meppel", "Coevorden", "Roden",
    "Beilen", "Zuidlaren",
    # Zeeland
    "Middelburg", "Vlissingen", "Goes", "Terneuzen", "Zierikzee",
    "Hulst", "Oostburg",
    # Limburg
    "Maastricht", "Venlo", "Heerlen", "Sittard", "Roermond", "Weert",
    "Kerkrade", "Geleen", "Venray", "Brunssum", "Landgraaf", "Valkenburg",
    "Stein", "Echt", "Gennep", "Panningen", "Meerssen",
]

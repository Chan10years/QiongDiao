/** Distinct silhouettes, rather than scaled copies of one cloud. */
export const cloudPresets = [
  {
    name: "cotton",
    height: 60,
    body: "M0 56 Q8 34 30 38 C29 17 48 8 65 17 C78 -3 109 0 119 24 C139 16 155 29 155 40 Q172 38 180 56Z",
    shade:
      "M0 56 Q15 40 38 47 C40 29 64 27 76 42 C90 22 112 29 121 45 Q143 34 158 49 Q172 46 180 56Z",
  },
  {
    name: "ribbon",
    height: 34,
    body: "M0 30 Q15 23 35 25 Q44 12 67 19 Q90 2 114 15 Q133 12 145 23 Q166 22 180 30Z",
    shade: "M7 30 Q38 26 57 27 Q82 18 104 24 Q125 20 144 27 L180 30Z",
  },
  {
    name: "three-peaks",
    height: 53,
    body: "M0 49 Q7 32 24 35 C21 9 53 7 59 30 C62 -3 108 -1 111 29 C126 9 153 19 153 37 Q172 33 180 49Z",
    shade: "M0 49 Q25 41 41 44 Q53 28 65 41 Q78 23 101 37 Q114 31 132 42 Q150 37 180 49Z",
  },
  {
    name: "round",
    height: 67,
    body: "M7 62 Q14 39 36 43 C20 19 55 1 76 17 C97 -4 135 8 135 35 C158 28 182 46 174 62Z",
    shade: "M7 62 Q34 46 52 54 C48 36 74 28 91 48 Q110 35 129 50 Q150 44 174 62Z",
  },
  {
    name: "trailing",
    height: 45,
    body: "M0 41 Q12 36 23 37 C18 15 45 3 62 18 C76 -1 108 12 108 30 Q125 22 139 33 Q157 30 180 41Z",
    shade: "M0 41 Q27 32 43 37 Q59 19 81 33 Q94 25 112 36 Q140 31 180 41Z",
  },
  {
    name: "tower",
    height: 75,
    body: "M9 70 Q9 49 35 50 C25 27 47 15 64 25 C56 0 97 -4 108 20 C133 7 151 32 140 48 Q166 43 177 70Z",
    shade: "M9 70 Q30 52 54 61 Q48 41 72 44 C66 24 100 23 110 48 Q139 36 148 60 Q165 57 177 70Z",
  },
] as const;

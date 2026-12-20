# A3 navigation comparison

Chromium rendered the public A1 captures and the local production build with JavaScript disabled. Both used the same viewport sizes and loaded fonts and images locally. The footer was aligned to the top of the viewport in isolation so that the height of the temporary A2 content would not shift the text between captures.

| Element | Width | Reference | Local | Differing pixels |
| --- | --- | --- | --- | --- |
| Header | 390 | [Before](header-390-before.png) | [After](header-390-after.png) | 0 |
| Header | 1440 | [Before](header-1440-before.png) | [After](header-1440-after.png) | 0 |
| Footer | 390 | [Before](footer-390-before.png) | [After](footer-390-after.png) | 390 on the last row |
| Footer | 1440 | [Before](footer-1440-before.png) | [After](footer-1440-after.png) | 0 |

The mobile footer measured 802.38 CSS pixels in both documents. The 803rd row includes the underlying page. On the disposal page 201 pixels differed on that row. Both headers and the desktop footer also matched on that page.

The original PNG and all four Poppins weights match the saved source files byte for byte. The order, text and destinations of the 117 static header links and eight footer links match on both pages. The search panel generates its results link only when a query has more than six matches. The old search implementation included a hidden placeholder before any query.

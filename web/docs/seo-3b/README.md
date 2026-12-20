# Additional release checks

Both targets ran on loopback. Neither target had credentials or access to production CRM records.

| Check | Staging mode | Production mode |
| --- | --- | --- |
| Public documents from A1 and partners | 182 returned 200 with the noindex header | 182 returned 200 without an indexing block |
| Canonical, Open Graph and JSON-LD origins | Public origin | Public origin |
| Alternative paths | 181 single 301s to 200 | 181 single 301s to 200 |
| XML | Legacy alias goes straight to the index. Three maps cover 182 pages | Same |
| Six search agents and llms.txt | Allowed on public pages | Allowed on public pages |
| CRM reviews, recent jobs, starting prices and photos | Pending approved path lists | Pending approved path lists |
| Original 181 document comparisons | 111 passed, 70 have unresolved images | 111 passed, 70 have unresolved images |

Indexing protection on the preview remains intentional. A password must also protect the entire preview at the reverse proxy before network exposure.

The [production-mode HTML report](seo-parity.html) and [JSON report](seo-parity.json) record the release checks separately from source comparisons. The [performance report](performance.md) shows the consented simulation. The [A7 guide](../a7/README.md) describes how to repeat the checks and supply approved block paths.

Launch remains blocked. These checks do not change the domain, WordPress or third-party services.

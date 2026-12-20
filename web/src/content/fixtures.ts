import type { SitePage } from "./types";

// Reviewed samples from the public inventory for exercising each template.
export const fixtures: SitePage[] = [
  {
    "path": "/",
    "kind": "home",
    "title": "Handyman in Denver | Tim Golden Hands",
    "description": "Handyman in Denver for repairs, furniture assembly, TV mounting and individual property maintenance. Tell us about your project.",
    "heading": "Handyman Services in Denver",
    "eyebrow": "TIM GOLDEN HANDS · DENVER AREA",
    "promise": "",
    "lead": "Your handyman in Denver for practical repairs and thoughtful home improvements. Tell us what you need — let’s get it done.",
    "crumbs": [],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Small fixes. Meaningful improvements.",
        "links": [
          {
            "href": "/services/plumbing-fixtures/",
            "label": "Plumbing Fixtures"
          },
          {
            "href": "/tv-mounting-in-the-denver-area/",
            "label": "TV Mounting"
          },
          {
            "href": "/services/",
            "label": "All Services"
          }
        ]
      },
      {
        "title": "Your handyman in Denver and nearby communities",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          },
          {
            "href": "/services/service-areas/",
            "label": "Service Areas"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/denver-tv-mantel-floating-shelves-mounting-portfolio-v2-768x1019.webp",
      "alt": "Wall-mounted television above a mantel with floating shelves on both sides",
      "width": 768,
      "height": 1019
    },
    "gallery": [
      {
        "src": "/media/denver-tv-mantel-floating-shelves-mounting-portfolio-v2-768x1019.webp",
        "alt": "Wall-mounted television above a mantel with floating shelves on both sides",
        "width": 768,
        "height": 1019
      },
      {
        "src": "/media/gallery-7-web-portfolio-v2-768x1024.webp",
        "alt": "Home gym equipment assembled indoors",
        "width": 768,
        "height": 1024
      },
      {
        "src": "/media/tv-dark-feature-wall-web-portfolio-v2-768x1024.webp",
        "alt": "Wall-mounted television above an electric fireplace on a dark stone-look feature wall",
        "width": 768,
        "height": 1024
      }
    ]
  },
  {
    "path": "/services/",
    "kind": "directory",
    "title": "Denver Handyman Services | Tim Golden Hands",
    "description": "Handyman services in Denver, Centennial and Aurora: repairs, assembly, painting, TV mounting and property maintenance. Get an estimate.",
    "heading": "Browse Handyman Services by Project",
    "eyebrow": "HANDYMAN SERVICES & PROPERTY MAINTENANCE",
    "promise": "",
    "lead": "From a larger renovation project to a practical repair, find help for your Denver-area home or business. Start with the service group that fits your plans.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/services/",
        "label": "All Services"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Handyman services",
        "links": [
          {
            "href": "/services/plumbing-fixtures/",
            "label": "Plumbing Fixtures"
          },
          {
            "href": "/tv-mounting-in-the-denver-area/",
            "label": "TV Mounting"
          },
          {
            "href": "/services/service-areas/",
            "label": "Service Areas"
          }
        ]
      }
    ]
  },
  {
    "path": "/services/plumbing-fixtures/",
    "kind": "section",
    "title": "Denver Plumbing Fixtures | Tim Golden Hands",
    "description": "Plumbing fixtures in Denver: replacements, minor repairs and compatible installations for kitchens and bathrooms. Get an estimate.",
    "heading": "Plumbing Fixtures in Denver",
    "eyebrow": "SERVICE CATEGORY",
    "promise": "Help with the fixtures you rely on every day.",
    "lead": "Selected replacements, minor repairs and compatible installations for kitchen and bathroom fixtures in Denver.",
    "crumbs": [
      {
        "href": "/services/",
        "label": "All Services"
      },
      {
        "href": "/services/plumbing-fixtures/",
        "label": "Plumbing Fixtures"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Plumbing fixtures",
        "links": [
          {
            "href": "/services/plumbing-fixtures/garbage-disposal-installation/",
            "label": "Garbage Disposal Installation"
          }
        ]
      }
    ]
  },
  {
    "path": "/services/plumbing-fixtures/garbage-disposal-installation/",
    "kind": "service",
    "title": "Garbage Disposal Installation Denver | Tim Golden Hands",
    "description": "Garbage disposal installation and replacement in Denver. Review unit compatibility, removal and cost, then request an estimate from Tim Golden Hands.",
    "heading": "Garbage Disposal Installation and Replacement in Denver",
    "eyebrow": "DENVER AREA HANDYMAN SERVICES",
    "promise": "Fit a compatible disposal to your kitchen sink.",
    "lead": "Installing a first disposal or replacing one in Denver? Send the product link and a photo under the sink. We check the sink mount, cabinet clearance, drain and existing power setup before confirming the work.",
    "crumbs": [
      {
        "href": "/services/",
        "label": "All Services"
      },
      {
        "href": "/services/plumbing-fixtures/",
        "label": "Plumbing Fixtures"
      },
      {
        "href": "/services/plumbing-fixtures/garbage-disposal-installation/",
        "label": "Garbage Disposal Installation"
      }
    ],
    "sections": [
      {
        "title": "Replacement or a first-time disposal installation?",
        "text": "For a replacement, send the old and new model details so we can review the existing sink, mounting and connections. For a first-time installation, tell us that no disposal is currently fitted: the available space, drainage and existing power need review before the work can be confirmed."
      },
      {
        "title": "What affects a garbage disposal installation estimate?",
        "text": "Your estimate depends on the existing setup and selected unit. We agree on the work and price before starting. Planning another appliance change? Include dishwasher installation in the same request so the connected work can be scoped together."
      },
      {
        "title": "A disposal replacement from our local work",
        "text": "In Centennial, we replaced a kitchen garbage disposal and installed a countertop air switch. Read the Centennial disposal project example . For a similar request, include the new model and whether a switch is already fitted; the setup still needs its own review."
      }
    ],
    "faq": [
      {
        "question": "Which areas do you cover for Garbage Disposal Installation?",
        "answer": "Tim Golden Hands LLC serves Denver and the metro area, including Centennial, Greenwood Village, Aurora, Englewood, Littleton, Lakewood, Parker and Golden. Add your ZIP code when you request an estimate."
      },
      {
        "question": "Are materials included?",
        "answer": "It depends on the job. Tell us which parts or products are already at the property and which still need to be bought, and Tim confirms what the estimate covers before the work begins."
      },
      {
        "question": "Can I add other small jobs to the same visit?",
        "answer": "Yes. List all the small tasks in one request and Tim can often handle them in the same visit, so you get more done in one trip."
      },
      {
        "question": "Does this include a new outlet or electrical wiring?",
        "answer": "No. Wiring, outlet installation and circuit changes are outside the offered scope. The unit needs a suitable existing power arrangement."
      },
      {
        "question": "Are removal and drain changes included?",
        "answer": "Old-unit removal steps and any additional drain or cabinet work need to be agreed in the estimate. If we replace the old unit, ask about adding haul-away to the replacement estimate. Standalone appliance collection is not offered."
      },
      {
        "question": "Will a more powerful disposal fit in the same space?",
        "answer": "Not automatically. Compare the specific model's body dimensions, mounting system and drain outlet position with the existing setup. The horsepower rating alone does not confirm clearance or connection compatibility."
      },
      {
        "question": "Does replacing the disposal also resolve a slow sink drain?",
        "answer": "Do not assume that it will. Describe the slow drainage when requesting the estimate so the drain concern can be assessed separately from fitting the new unit. Any additional drain work needs its own agreed scope."
      },
      {
        "question": "Can you install a disposal where there has never been one?",
        "answer": "Choose Discuss a new installation in the form. We first review the sink opening, space, drainage and existing power. A new location is not automatically ready for a disposal; new wiring, outlets or circuits and replacement of main water or sewer lines are outside this service."
      },
      {
        "question": "Is this a disposal repair or a drain-clearing service?",
        "answer": "This page covers installation or replacement of an agreed compatible unit. Describe any humming, leakage or slow drainage, but do not assume that a new disposal will resolve those symptoms. A minor sink drain problem can be reviewed separately; a main sewer blockage is not included in disposal installation."
      }
    ],
    "groups": [
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          }
        ]
      },
      {
        "title": "Related services",
        "links": [
          {
            "href": "/services/plumbing-fixtures/",
            "label": "Plumbing Fixtures"
          },
          {
            "href": "/services/",
            "label": "All Services"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/Golden-Spark-Garbage-Disposal-Installation-clean-poster-v01.webp",
      "alt": "",
      "width": 960,
      "height": 720
    },
    "options": [
      "Replacement",
      "Discuss a new installation"
    ],
    "icon": "M8 11h48v10H8zM23 21v9h25v23H23zM28 53v6M23 43H12V30h-5M48 40h10v17M29 35h13m-13 6h13"
  },
  {
    "path": "/services/service-areas/",
    "kind": "areas",
    "title": "Denver Handyman Service Areas | Tim Golden Hands",
    "description": "Explore handyman service areas around Denver, including Centennial, Aurora, Lakewood, Castle Rock and Boulder. Request service.",
    "heading": "Handyman Service Areas Around Denver",
    "eyebrow": "HANDYMAN SERVICE AREAS",
    "promise": "",
    "lead": "Our coverage includes Denver and the cities, towns and communities listed below. Tim Golden Hands helps homeowners, renters and businesses with practical repairs, installations, assembly and property maintenance. Use this guide to find your location, then get in touch to discuss the work.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/services/service-areas/",
        "label": "Service Areas"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Service areas",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          }
        ]
      }
    ]
  },
  {
    "path": "/handyman-denver/",
    "kind": "city",
    "title": "Denver Handyman | Repairs & Installation | Tim Golden Hands",
    "description": "Handyman in Denver for repairs, mounting, assembly and fixture installation. Send your job list and photos; the price is confirmed before work begins.",
    "heading": "Handyman in Denver for Repairs and Installation",
    "eyebrow": "",
    "promise": "",
    "lead": "One repair or a list of jobs: get handyman help in Denver for drywall repairs, door adjustments, wall mounting, furniture assembly and agreed installation work at your home, rental or office.",
    "crumbs": [
      {
        "href": "/services/service-areas/",
        "label": "Service Areas"
      },
      {
        "href": "/handyman-denver/",
        "label": "Denver"
      }
    ],
    "sections": [
      {
        "title": "Handyman work in Denver",
        "text": "Denver is both a city and a county, and its housing ranges from early-1900s brick bungalows and Denver Squares to mid-century ranches, newer townhomes and condo buildings. Older homes often have plaster walls, settled door frames and original trim, while newer buildings usually have drywall and HOA or building rules about access and work hours."
      },
      {
        "title": "Repairs and installations for your Denver job list",
        "text": "You can request one job or send us a list of repairs and installations to review together. Examples include:"
      },
      {
        "title": "Planning a larger property improvement?",
        "text": "Our work also includes interior painting, office updates, wall finishes, interior doors, deck repair, painting and staining , and other property improvements. Explore those services if your plans go beyond a repair list."
      }
    ],
    "faq": [
      {
        "question": "Do you work in older Denver homes with plaster walls?",
        "answer": "Yes. Plaster and lath behave differently from drywall when hanging shelves, mirrors or TVs, so tell us if you know the wall type. We choose fixings to suit the wall and the load, and we may ask for a photo of the wall first."
      },
      {
        "question": "Can you work in a Denver condo or apartment building?",
        "answer": "Yes, with the building's rules in mind. Let us know about elevator reservations, loading areas, parking and any work-hour limits from your HOA or property manager when you send the request."
      },
      {
        "question": "Which Denver neighborhoods do you cover?",
        "answer": "We cover Denver as a whole, from central neighborhoods to the edges of the city. Include your ZIP code with the request so we can confirm the visit."
      }
    ],
    "groups": [
      {
        "title": "Popular in Denver",
        "links": [
          {
            "href": "/services/plumbing-fixtures/garbage-disposal-installation/",
            "label": "Garbage Disposal Installation"
          },
          {
            "href": "/tv-mounting-in-the-denver-area/",
            "label": "TV Mounting"
          }
        ]
      },
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          },
          {
            "href": "/services/service-areas/",
            "label": "Service Areas"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/tv-dark-feature-wall-web-portfolio-v2-768x1024.webp",
      "alt": "Wall-mounted television above an electric fireplace on a dark stone-look feature wall",
      "width": 768,
      "height": 1024
    },
    "city": "Denver"
  },
  {
    "path": "/services/service-areas/centennial/",
    "kind": "city",
    "title": "Handyman in Centennial, CO | Home Repairs | Tim Golden Hands",
    "description": "Handyman services in Centennial for repairs, installation, assembly and fixture replacement. Send your task list and photos to plan the work.",
    "heading": "Handyman Services in Centennial",
    "eyebrow": "CENTENNIAL HANDYMAN SERVICES",
    "promise": "One repair or a list of jobs around your home.",
    "lead": "Need a wall patched, a TV mounted or a vanity installed in Centennial, CO? Send your ZIP code and a photo of each job so we can review the work together.",
    "crumbs": [
      {
        "href": "/services/service-areas/",
        "label": "Service Areas"
      },
      {
        "href": "/services/service-areas/centennial/",
        "label": "Centennial"
      }
    ],
    "sections": [
      {
        "title": "Handyman work in Centennial",
        "text": "Centennial is a largely residential city in Arapahoe County, made up mostly of single-family neighborhoods and townhome communities, many with HOA guidelines for exterior work. Typical requests include worn drywall and trim, sticking doors, fixture replacements and furniture or outdoor kit assembly."
      },
      {
        "title": "Start with the work your home needs",
        "text": "A bathroom vanity replacement and a door that drops against its frame need different preparation. Tell Tim Golden Hands what you want fixed or installed at your Centennial property, and we can review the details before agreeing on the work. A short list is useful even when you are not sure which service fits."
      },
      {
        "title": "A recent Centennial project",
        "text": "We replaced a kitchen garbage disposal and installed a countertop air switch at a Centennial home. If you’re planning a similar replacement, share the new disposal’s product link and tell us whether you already have a switch."
      }
    ],
    "faq": [
      {
        "question": "Do I need HOA approval before exterior work in Centennial?",
        "answer": "It depends on your HOA. Fence, deck and other exterior changes are often covered by community guidelines, so check them before the visit and tell us about any required colors or materials."
      },
      {
        "question": "Can you handle several small jobs in one Centennial visit?",
        "answer": "Yes. List each task with its room and quantity, starting with the most important. We review the whole list and confirm what fits into one visit."
      },
      {
        "question": "Do you assemble outdoor kits in Centennial backyards?",
        "answer": "Yes, including gazebos, pergolas and playsets. Send the model, the kit status and photos of the location so we can check access and the surface."
      }
    ],
    "groups": [
      {
        "title": "Popular in Centennial",
        "links": [
          {
            "href": "/services/service-areas/centennial/drywall-repair/",
            "label": "Drywall Repair in Centennial"
          }
        ]
      },
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/",
            "label": "Service Areas"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/denver-tv-mantel-floating-shelves-mounting-portfolio-v2-768x1019.webp",
      "alt": "Wall-mounted television above a mantel with floating shelves on both sides",
      "width": 768,
      "height": 1019
    },
    "city": "Centennial"
  },
  {
    "path": "/services/service-areas/centennial/drywall-repair/",
    "kind": "city-service",
    "title": "Drywall Repair in Centennial, CO | Tim Golden Hands",
    "description": "Drywall repair in Centennial for holes, cracks, old anchor marks and water-damaged patches. Send photos and sizes to plan the repair.",
    "heading": "Drywall Repair in Centennial",
    "eyebrow": "CENTENNIAL HANDYMAN SERVICES",
    "promise": "Describe the damage. Decide where the finishing stops.",
    "lead": "For a wall patch or damaged ceiling area in Centennial, send the location, approximate size and a wider view of the room. We review the cause, repair area and finish before agreeing on the work.",
    "crumbs": [
      {
        "href": "/services/service-areas/",
        "label": "Service Areas"
      },
      {
        "href": "/services/service-areas/centennial/",
        "label": "Centennial"
      },
      {
        "href": "/services/service-areas/centennial/drywall-repair/",
        "label": "Drywall Repair in Centennial"
      }
    ],
    "sections": [
      {
        "title": "Drywall repair in Centennial: what to know",
        "text": "In Centennial homes, drywall repairs often follow a move, a removed TV mount or shelf, a door handle hitting the wall, or a past leak that has since been fixed. The size of the damage, the wall or ceiling texture and whether the area will be painted afterwards all shape the repair."
      },
      {
        "title": "Start with a dry, understood repair area",
        "text": "An old TV bracket hole, a dent behind a door and a stained ceiling are different requests. For your Centennial property, tell us what caused the damage if you know and whether the surface is still damp. An active leak must be addressed before cosmetic patching; drywall repair does not include finding a leak, structural repairs or mold treatment."
      },
      {
        "title": "Agree on patching, texture and painting separately",
        "text": "Choose the result you are requesting: a patched surface, texture work, primer and a touch-up, or painting a wider wall or ceiling area. A repair is not automatically a complete repaint. Existing paint color, sheen and age can make a small touch-up visible even when leftover paint is available; an invisible match is not promised."
      }
    ],
    "faq": [
      {
        "question": "Can you patch holes left by an old TV mount in Centennial?",
        "answer": "Yes. Send photos of the holes and the surrounding wall so we can plan the patch, texture and paint touch-up."
      },
      {
        "question": "Can you repair a ceiling patch after a fixed leak?",
        "answer": "Yes, once the source has been repaired and the area is dry. Tell us when the leak was fixed and send photos of the stain or damage."
      }
    ],
    "groups": [
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/",
            "label": "Service Areas"
          }
        ]
      },
      {
        "title": "Related services",
        "links": [
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          },
          {
            "href": "/services/",
            "label": "All Services"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/Golden-Spark-Drywall-Repair-clean-poster-v02.webp",
      "alt": "",
      "width": 960,
      "height": 720
    },
    "city": "Centennial",
    "options": [
      "Patching",
      "Texture",
      "Painting"
    ]
  },
  {
    "path": "/tv-mounting-in-the-denver-area/",
    "kind": "tv",
    "title": "TV Mounting Service in Denver, CO | Tim Golden Hands",
    "description": "Estimate TV mounting in Denver online. Choose the screen size, wall type, mount and extras to see itemized pricing before requesting an appointment.",
    "heading": "TV Mounting Service in Denver",
    "eyebrow": "DENVER AREA HANDYMAN SERVICES",
    "promise": "See your TV mounting estimate before you send a request.",
    "lead": "One TV or several. Your own mount or a mount from us. Compare your options and itemized pricing below.",
    "crumbs": [
      {
        "href": "/services/",
        "label": "All Services"
      },
      {
        "href": "/tv-mounting-in-the-denver-area/",
        "label": "TV Mounting"
      }
    ],
    "sections": [
      {
        "title": "Build your TV setup.",
        "text": "Select your TV size, wall material and mount to see an itemized estimate. We confirm the setup and scope before booking."
      },
      {
        "title": "Completed TV installations",
        "text": "See a Denver feature-wall installation, an Englewood fireplace installation and a TV with shelving. Select a photo to view it full size."
      },
      {
        "title": "TV model and mount compatibility",
        "text": "Send the exact TV model and mount model. The brand name alone does not establish fit. Choose a preparation guide for your television or mount."
      }
    ],
    "faq": [
      {
        "question": "Which areas do you cover for TV Mounting?",
        "answer": "Tim Golden Hands LLC serves Denver and the metro area, including Centennial, Greenwood Village, Aurora, Englewood, Littleton, Lakewood, Parker and Golden. Add your ZIP code when you request an estimate."
      },
      {
        "question": "Are materials included?",
        "answer": "It depends on the job. Tell us which parts or products are already at the property and which still need to be bought, and Tim confirms what the estimate covers before the work begins."
      },
      {
        "question": "Can I add other small jobs to the same visit?",
        "answer": "Yes. List all the small tasks in one request and Tim can often handle them in the same visit, so you get more done in one trip."
      },
      {
        "question": "Can I use my own TV mount?",
        "answer": "Yes. Use your own mount, or select a flat, tilt or swivel mount to purchase in the calculator. We check compatibility with your TV before installation."
      },
      {
        "question": "Can you mount a TV on brick, stone or tile?",
        "answer": "Brick and stone or tile are options in our TV mounting calculator, alongside drywall/studs. We confirm wall suitability and mounting details before work."
      },
      {
        "question": "Can you mount a TV larger than 65 inches?",
        "answer": "Yes. We'll confirm the installation details, including the TV's weight, mount and lifting arrangements, before the visit."
      },
      {
        "question": "What are the options for hiding cables?",
        "answer": "We can discuss  cable concealment and soundbar installation  as part of the setup. Electrical work and routing wires inside a wall are separate from a standard installation estimate."
      },
      {
        "question": "Can you repair holes from an old mount?",
        "answer": "Yes. Patching and painting can be included in the estimate. Our guide to  spackle and joint compound  explains the materials used for small drywall repairs."
      }
    ],
    "groups": [
      {
        "title": "TV mounting by brand",
        "links": [
          {
            "href": "/tv-mounting-in-the-denver-area/lg-tv-mounting/",
            "label": "LG TV Mounting in Denver"
          }
        ]
      },
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/Golden-Spark-TV-Mounting-clean-poster-v02.webp",
      "alt": "",
      "width": 960,
      "height": 720
    }
  },
  {
    "path": "/tv-mounting-in-the-denver-area/lg-tv-mounting/",
    "kind": "brand",
    "title": "LG TV Mounting in Denver, CO | Tim Golden Hands",
    "description": "LG TV Mounting in Denver, Centennial, Aurora and nearby. Send the TV size and wall type for an estimate.",
    "heading": "LG TV Mounting in Denver",
    "eyebrow": "",
    "promise": "Plan the bracket, wall clearance and cable access around your exact LG model.",
    "lead": "Send the full LG model number, screen size, product link and details of the mount you have or are considering. Tim Golden Hands can review your Denver-area mounting request using the instructions for the specific television and bracket.",
    "crumbs": [
      {
        "href": "/tv-mounting-in-the-denver-area/",
        "label": "TV Mounting"
      },
      {
        "href": "/tv-mounting-in-the-denver-area/lg-tv-mounting/",
        "label": "LG TV Mounting in Denver"
      }
    ],
    "sections": [
      {
        "title": "Match the bracket to the exact LG model",
        "text": "Provide the model numbers of both the TV and mount, plus photographs of any supplied screws, spacers and brackets. The television’s instructions and the mount’s specifications determine compatibility; the LG name and screen size alone are not enough."
      },
      {
        "title": "OLED and flush-wall preparation",
        "text": "LG OLED models do not all use the same mounting arrangement or include the same bracket. Check the instruction manual and package contents for your exact model. Send the bracket model number and photographs of the hardware rather than relying on the OLED name alone."
      },
      {
        "title": "Balance wall clearance and access",
        "text": "Show the wall material, intended screen position, power outlet and cable connections. Include any cable plugs, adapters or devices that must remain accessible behind or beside the screen. A close-to-wall position must be considered alongside cable clearance, ventilation requirements and access for servicing."
      }
    ],
    "faq": [
      {
        "question": "Which areas do you cover for LG TV Mounting?",
        "answer": "Tim Golden Hands LLC serves Denver and the metro area, including Centennial, Greenwood Village, Aurora, Englewood, Littleton, Lakewood, Parker and Golden. Add your ZIP code when you request an estimate."
      },
      {
        "question": "Are materials included?",
        "answer": "It depends on the job. Tell us which parts or products are already at the property and which still need to be bought, and Tim confirms what the estimate covers before the work begins."
      },
      {
        "question": "Can I add other small jobs to the same visit?",
        "answer": "Yes. List all the small tasks in one request and Tim can often handle them in the same visit, so you get more done in one trip."
      },
      {
        "question": "Can you use the bracket already on my wall?",
        "answer": "Send its model, photos and the exact new LG model. The bracket's fit, capacity, hardware, condition and attachment all need review. A previous TV hanging there does not confirm suitability for the replacement."
      },
      {
        "question": "Will my OLED sit completely flush?",
        "answer": "That depends on the exact television, bracket, wall and cable arrangement. Some model-specific mounts are designed for a close fit, but connections and access still matter. We cannot promise a flush result from the series name alone."
      },
      {
        "question": "Can the TV go above a fireplace?",
        "answer": "Include photos of the fireplace, wall and intended location, plus the relevant product instructions. Heat exposure, viewing height, supporting construction and cable access need assessment. A fireplace location is not automatically suitable."
      },
      {
        "question": "Does mounting include a hidden power cord or new outlet?",
        "answer": "No. Do not assume a standard mounting request includes routing a power cord inside the wall, installing an outlet or changing building wiring. Describe your cable goals so the permitted scope and any separate work can be clarified before booking."
      },
      {
        "question": "What if the LG TV is still in its box?",
        "answer": "Send the model from the order or packaging and tell us where the box is located. Keep the supplied parts and manuals together. Mention stairs, narrow routes or handling needs before the visit; moving a large television between floors is not assumed."
      },
      {
        "question": "Is the calculator a confirmed quote for my LG?",
        "answer": "The main TV calculator is an initial estimate for the choices entered. The actual model, bracket, wall and access details still need review. Submitting the request does not confirm a price or appointment."
      }
    ],
    "groups": [
      {
        "title": "Related services",
        "links": [
          {
            "href": "/tv-mounting-in-the-denver-area/",
            "label": "TV Mounting"
          }
        ]
      },
      {
        "title": "Also serving",
        "links": [
          {
            "href": "/handyman-denver/",
            "label": "Denver"
          },
          {
            "href": "/services/service-areas/centennial/",
            "label": "Centennial"
          }
        ]
      }
    ],
    "image": {
      "src": "/media/Golden-Spark-TV-Mounting-clean-poster-v02.webp",
      "alt": "",
      "width": 960,
      "height": 720
    }
  },
  {
    "path": "/gallery/",
    "kind": "gallery",
    "title": "Handyman Project Gallery | Tim Golden Hands",
    "description": "Browse our handyman project gallery for assembly, mounting and home improvement examples. Discuss your Denver-area project.",
    "heading": "Our Gallery",
    "eyebrow": "",
    "promise": "",
    "lead": "Explore our portfolio of completed projects showcasing the quality, precision, and care we bring to every job. See the difference Tim Golden Hands can make!",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/gallery/",
        "label": "Our Gallery"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [],
    "gallery": [
      {
        "src": "/media/denver-tv-mantel-floating-shelves-mounting-portfolio-v2-768x1019.webp",
        "alt": "Wall-mounted television above a mantel with floating shelves on both sides",
        "width": 768,
        "height": 1019
      },
      {
        "src": "/media/gallery-7-web-portfolio-v2-768x1024.webp",
        "alt": "Home gym equipment assembled indoors",
        "width": 768,
        "height": 1024
      },
      {
        "src": "/media/tv-dark-feature-wall-web-portfolio-v2-768x1024.webp",
        "alt": "Wall-mounted television above an electric fireplace on a dark stone-look feature wall",
        "width": 768,
        "height": 1024
      }
    ]
  },
  {
    "path": "/about/",
    "kind": "about",
    "title": "About Tim Golden Hands | Denver Handyman Services",
    "description": "Meet Tim Golden Hands, offering handyman repairs, furniture assembly, TV installation and property maintenance in the Denver area.",
    "heading": "About Tim Golden Hands",
    "eyebrow": "",
    "promise": "",
    "lead": "At Tim Golden Hands , we offer dependable handyman and property maintenance services for both residential and commercial clients. With over seven years of experience, we prioritize quality, transparency, and exceptional customer service. Whether it’s furniture assembly , TV mounting , or agreed property maintenance , we review the products, surfaces and access before agreeing on the work.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/about/",
        "label": "About Us"
      }
    ],
    "sections": [
      {
        "title": "Building Trust Through Quality Workmanship and Exceptional Service",
        "text": "Our team of skilled professionals takes pride in delivering outstanding results for every project. By listening carefully to your needs, we provide personalized solutions designed to meet your goals. With flexible payment options and a 30-day quality guarantee, you can count on us for any home or business improvement."
      }
    ],
    "faq": [],
    "groups": [
      {
        "title": "Our work",
        "links": [
          {
            "href": "/services/",
            "label": "All Services"
          },
          {
            "href": "/gallery/",
            "label": "Our Gallery"
          }
        ]
      }
    ]
  },
  {
    "path": "/contact/",
    "kind": "contact",
    "title": "Contact Tim Golden Hands | Denver Handyman",
    "description": "Contact Tim Golden Hands for Denver-area handyman work. Send project details through our form, or reach us by phone or email.",
    "heading": "Contact Tim Golden Hands",
    "eyebrow": "CONTACT TIM GOLDEN HANDS",
    "promise": "",
    "lead": "Contact Tim Golden Hands for handyman repairs, home improvements and individual maintenance tasks in the Denver area. Share what needs attention so we can review your project.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/contact/",
        "label": "Contact Us"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": []
  },
  {
    "path": "/book-online/",
    "kind": "booking",
    "title": "Request Handyman Service in Denver | Tim Golden Hands",
    "description": "Request handyman service in the Denver area. Send your repair list, project details and preferred timing for a scope review.",
    "heading": "Request Handyman Service in Denver",
    "eyebrow": "",
    "promise": "",
    "lead": "Tell us what you need done and where. We’ll review your request and get back to you to discuss the work and timing.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/book-online/",
        "label": "Book Online"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": []
  },
  {
    "path": "/blog/",
    "kind": "blog",
    "title": "Handyman Tips & Home Repair Blog | Tim Golden Hands",
    "description": "Read practical handyman tips for small repairs, home maintenance and project planning from Tim Golden Hands in the Denver area.",
    "heading": "Blog",
    "eyebrow": "",
    "promise": "",
    "lead": "Read practical handyman tips for small repairs, home maintenance and project planning from Tim Golden Hands in the Denver area.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/blog/",
        "label": "Blog"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Blog",
        "links": [
          {
            "href": "/2026/10/09/loose-towel-bar-check-mount/",
            "label": "Loose Towel Bar? Check the Mount Before Tightening Again"
          }
        ]
      },
      {
        "title": "Categories",
        "links": [
          {
            "href": "/category/bathroom-repairs/",
            "label": "Bathroom Repairs"
          }
        ]
      }
    ]
  },
  {
    "path": "/2026/10/09/loose-towel-bar-check-mount/",
    "kind": "article",
    "title": "Loose Towel Bar? Check the Mount | Tim Golden Hands",
    "description": "A loose towel bar may have a loose screw, bracket or damaged wall. Learn what to check before planning a bathroom mounting repair.",
    "heading": "Loose Towel Bar? Check the Mount Before Tightening Again",
    "eyebrow": "Bathroom Repairs",
    "promise": "",
    "lead": "A loose towel bar does not always need the same repair. The visible post may be loose on its bracket, the bracket may be moving against the wall, or the wall around an anchor may be damaged. Tightening the first screw you find can miss the actual problem.",
    "crumbs": [
      {
        "href": "/blog/",
        "label": "Blog"
      },
      {
        "href": "/category/bathroom-repairs/",
        "label": "Bathroom Repairs"
      },
      {
        "href": "/2026/10/09/loose-towel-bar-check-mount/",
        "label": "Loose Towel Bar? Check the Mount Before Tightening Again"
      }
    ],
    "sections": [
      {
        "title": "Identify the mounting system",
        "text": "Check the underside of each decorative post and look up the product model if available. Some accessories use a small set screw. Others have a clip or release tab, so an opening under the post is not necessarily a screw hole."
      },
      {
        "title": "Three places a loose towel bar can move",
        "text": "Moen’s set-screw installation instructions distinguish the screw holding the bracket to the wall from the set screw holding the visible post. That distinction is useful when describing the fault."
      },
      {
        "title": "Do not choose a bigger fastener by guesswork",
        "text": "The accessory instructions, wall material and condition of the mounting point determine the attachment method. An anchor intended for one surface is not a universal fix. A damaged hole may need preparation, and a new accessory may not align with the old holes."
      },
      {
        "title": "A towel bar is not a grab bar",
        "text": "Do not use an ordinary towel bar to support your body when standing up or stepping into a bath. A purpose-designed grab bar has its own product and installation requirements. Moen provides separate grab-bar identification and installation guidance . Making a towel bar feel firmer does not turn it into a safety support."
      },
      {
        "title": "Send the details that help plan a repair",
        "text": "For a loose towel bar, take a wide photo showing nearby fixtures, a close-up of each post and a clear view of any damaged wall. Include the brand or model, the bar’s approximate length and whether one or both ends move. Keep any loose brackets, screws and instructions together."
      }
    ],
    "faq": [],
    "groups": [],
    "published": "2026-10-09"
  },
  {
    "path": "/category/bathroom-repairs/",
    "kind": "category",
    "title": "Bathroom Repairs Archives - Tim Golden Hands",
    "description": "Troubleshoot a running toilet or loose towel bar. Read practical checks, product details to record and when to request bathroom fixture or accessory repairs.",
    "heading": "Bathroom Repairs",
    "eyebrow": "",
    "promise": "",
    "lead": "Troubleshoot a running toilet or loose towel bar. Read practical checks, product details to record and when to request bathroom fixture or accessory repairs.",
    "crumbs": [
      {
        "href": "/blog/",
        "label": "Blog"
      },
      {
        "href": "/category/bathroom-repairs/",
        "label": "Bathroom Repairs"
      }
    ],
    "sections": [],
    "faq": [],
    "groups": [
      {
        "title": "Bathroom Repairs",
        "links": [
          {
            "href": "/2026/10/09/loose-towel-bar-check-mount/",
            "label": "Loose Towel Bar? Check the Mount Before Tightening Again"
          }
        ]
      }
    ]
  },
  {
    "path": "/privacy/",
    "kind": "privacy",
    "title": "Privacy Policy | Tim Golden Hands LLC",
    "description": "How Tim Golden Hands LLC collects, uses, stores and protects personal information from customers and website visitors.",
    "heading": "Privacy Policy",
    "eyebrow": "Tim Golden Hands LLC",
    "promise": "",
    "lead": "How Tim Golden Hands LLC collects, uses, stores and protects personal information from customers and website visitors.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/privacy/",
        "label": "Privacy Policy"
      }
    ],
    "sections": [
      {
        "title": "1. Who we are",
        "text": "Tim Golden Hands LLC (“Tim Golden Hands”, “we”, “us”, “our”) is a handyman and home maintenance business serving the Denver, Colorado area. This Privacy Policy explains what personal information we collect when you contact us, including through our website, through Thumbtack, by phone, text or email, how we use and store it, and the choices you have."
      },
      {
        "title": "2. Information we collect",
        "text": "We only collect information that helps us respond to your request and do the work you asked for."
      }
    ],
    "faq": [],
    "groups": []
  },
  {
    "path": "/terms/",
    "kind": "terms",
    "title": "Terms of Service | Tim Golden Hands LLC",
    "description": "Terms of Service for the Tim Golden Hands LLC website and its private lead-response integration.",
    "heading": "Terms of Service",
    "eyebrow": "Tim Golden Hands LLC",
    "promise": "",
    "lead": "Terms of Service for the Tim Golden Hands LLC website and its private lead-response integration.",
    "crumbs": [
      {
        "href": "/",
        "label": "Home"
      },
      {
        "href": "/terms/",
        "label": "Terms of Service"
      }
    ],
    "sections": [
      {
        "title": "1. About these terms",
        "text": "These Terms of Service (“Terms”) apply to the website https://golden-handyman.com and to the private, internal software integration (“Integration”) that Tim Golden Hands LLC (“Tim Golden Hands”, “we”, “us”, “our”) operates to manage its own customer requests, including requests received through Thumbtack. By using our website or contacting us, you agree to these Terms."
      },
      {
        "title": "5. Privacy",
        "text": "How we collect, use, store and delete personal information is described in our Privacy Policy: https://golden-handyman.com/privacy"
      }
    ],
    "faq": [],
    "groups": []
  }
];

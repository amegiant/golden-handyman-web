// Short introductions and scope summaries for the existing service pages.
// Local versions keep their own city-specific heading, body and questions.
export type ServiceBrief = {
  intro: string;
  included: string[];
  estimate?: { prompt: string; id?: string };
};

const briefs: Record<string, ServiceBrief> = {
  "assembly-home-safety": {
    intro: "We assemble furniture and equipment and fit safety hardware for your home.",
    included: ["Beds, desks and storage units", "Outdoor kits and gym equipment", "Cabinet locks and anti-tip restraints"],
  },
  "academy-sports-assembly": {
    intro: "We assemble your Academy Sports equipment where you plan to use it.",
    included: ["Model and parts review", "Treadmills, bikes and rowing machines", "Room layout and clearance checks"],
  },
  "amazon-furniture-assembly": {
    intro: "We put together Amazon furniture from your product links and instructions.",
    included: ["Item and hardware check", "Beds, desks and dressers", "Review of any unfinished assembly"],
  },
  "article-furniture-assembly": {
    intro: "We assemble your Article furniture in its intended room.",
    included: ["Sofa, table or bed assembly", "Supplied fittings and hardware", "Placement and space checks"],
  },
  "ashley-furniture-assembly": {
    intro: "We help put your Ashley furniture together, one item or a room at a time.",
    included: ["Bedroom and dining furniture", "Home office pieces", "Assembly from the supplied parts"],
  },
  "baby-furniture-assembly": {
    intro: "We assemble cribs, dressers and other nursery furniture using the maker’s instructions.",
    included: ["Model and parts review", "Frame and supplied hardware assembly", "Check of required restraints"],
  },
  "basketball-hoop-assembly": {
    intro: "We assemble compatible basketball hoops on a suitable, prepared site.",
    included: ["Hoop model and parts review", "Site and access check", "Assembly to the maker’s instructions"],
  },
  "bed-frame-assembly": {
    intro: "We put your bed frame together in the room where it will stay.",
    included: ["Frame and support assembly", "Supplied slats and fittings", "Storage components where supplied"],
  },
  "bobs-furniture-assembly": {
    intro: "We assemble Bob’s furniture from boxes or help with a partly built piece.",
    included: ["Bed frames, tables and storage", "Parts and condition review", "Assembly in the intended room"],
  },
  "bush-furniture-assembly": {
    intro: "We assemble your Bush Furniture pieces using the exact product instructions.",
    included: ["Model and layout review", "Panel and hardware assembly", "Fit in the intended workspace"],
  },
  "cabinet-child-locks": {
    intro: "We fit the child locks you’ve chosen to suitable cabinet doors and drawers.",
    included: ["Surface and clearance check", "Lock and catch placement", "Opening and closing check"],
  },
  "closet-installation": {
    intro: "We install your closet system to the agreed layout.",
    included: ["Closet measurements and wall review", "Assembly of the supplied components", "Mounting on suitable supports"],
  },
  "closetmaid-installation": {
    intro: "We install the ClosetMaid components you’ve selected for your space.",
    included: ["System and layout review", "Wall and fixing checks", "Closet and storage assembly"],
  },
  "costco-furniture-assembly": {
    intro: "We assemble selected furniture, fitness equipment and outdoor kits from Costco.",
    included: ["Item and model review", "Access and site checks", "Assembly of the agreed pieces"],
  },
  "crate-and-barrel-furniture-assembly": {
    intro: "We put together the Crate & Barrel pieces you’ve chosen for your room.",
    included: ["Review of parts and item numbers", "Assembly in the intended location", "Check of required anchoring"],
  },
  "desk-assembly": {
    intro: "We assemble home office desks and workstations in their final positions.",
    included: ["Desktop and frame assembly", "Drawers and supplied accessories", "Clearance for moving parts"],
  },
  "dicks-sporting-goods-assembly": {
    intro: "We assemble your fitness equipment from DICK’S Sporting Goods.",
    included: ["Equipment and model review", "Frame and accessory assembly", "Workout space and clearance checks"],
  },
  "dresser-assembly": {
    intro: "We assemble your dresser and fit the drawers and supplied hardware.",
    included: ["Frame and drawer assembly", "Runner and hardware fitting", "Review of required wall restraints"],
  },
  "furniture-anti-tip-anchoring": {
    intro: "We fit compatible restraints to help secure tall furniture to suitable walls.",
    included: ["Dresser, cabinet or bookcase review", "Wall and restraint compatibility", "Fitting at approved attachment points"],
  },
  "furniture-assembly": {
    estimate: { prompt: "Include each product link, quantity and room. If the retailer no longer lists the item, a photo of the model label or instructions helps." },
    intro: "We assemble a single piece or a full list of furniture at your home or office.",
    included: ["Beds, desks and storage furniture", "Seating and outdoor furniture", "Partly assembled items by agreement"],
  },
  "game-table-assembly": {
    intro: "We assemble your game table with space to build and play.",
    included: ["Table and parts review", "Room and access checks", "Frame and playing surface assembly"],
  },
  "gazebo-pergola-assembly": {
    intro: "We assemble your gazebo or pergola kit on a prepared site.",
    included: ["Kit and parts review", "Base and anchoring checks", "Frame and roof kit assembly"],
  },
  "grill-assembly": {
    intro: "We assemble your grill, cart and agreed accessories from the supplied kit.",
    included: ["Model and component review", "Body and cart assembly", "Fitting supplied shelves and accessories"],
  },
  "gym-equipment-assembly": {
    intro: "We assemble exercise machines, benches and home gym equipment.",
    included: ["Treadmills, bikes and ellipticals", "Benches and strength equipment", "Placement and clearance checks"],
  },
  "ikea-furniture-assembly": {
    intro: "We assemble the IKEA pieces you’ve chosen in the rooms where you’ll use them.",
    included: ["Product and parts review", "Flat-pack furniture assembly", "Review of wall fixing requirements"],
  },
  "ikea-pax-assembly": {
    intro: "We assemble your IKEA PAX wardrobe around the layout you’ve planned.",
    included: ["Frame layout and clearance checks", "Assembly of selected components", "Required anchoring review"],
  },
  "lowes-assembly": {
    intro: "We assemble selected furniture and outdoor kits purchased at Lowe’s.",
    included: ["Storage cabinets and furniture", "Patio pieces and outdoor kits", "Review of the site and base"],
  },
  "macys-furniture-assembly": {
    intro: "We put together the Macy’s furniture delivered to your home.",
    included: ["Beds, tables and desks", "Review of supplied parts", "Assembly in the intended room"],
  },
  "murphy-bed-assembly-installation": {
    intro: "We assemble and install compatible wall beds with room to open and close.",
    included: ["Wall and support review", "Frame and mechanism assembly", "Mounting and movement check"],
  },
  "office-depot-furniture-assembly": {
    intro: "We assemble Office Depot furniture in your home or shared workspace.",
    included: ["Desk and office furniture assembly", "Review of hardware and parts", "Layout and access checks"],
  },
  "overhead-garage-storage-rack-installation": {
    intro: "We mount your garage storage rack to a suitable ceiling structure.",
    included: ["Rack size and location review", "Door and opener clearance check", "Overhead rack assembly and fitting"],
  },
  "playset-assembly": {
    intro: "We put together selected playset kits in a suitable outdoor space.",
    included: ["Kit and parts review", "Site and clearance checks", "Assembly to manufacturer instructions"],
  },
  "pottery-barn-furniture-assembly": {
    intro: "We assemble your Pottery Barn pieces in the layout you’ve planned.",
    included: ["Beds, tables and desks", "Storage furniture assembly", "Review of parts and room layout"],
  },
  "prefabricated-shed-assembly": {
    intro: "We assemble your prefabricated shed kit on a prepared base.",
    included: ["Kit size and model review", "Foundation and access checks", "Assembly of the supplied structure"],
  },
  "sams-club-assembly": {
    intro: "We assemble selected furniture and kits from Sam’s Club.",
    included: ["Dining and storage furniture", "Outdoor kit assembly", "Condition and site review"],
  },
  "sauder-furniture-assembly": {
    intro: "We assemble Sauder furniture from your model’s instructions.",
    included: ["Model and fittings review", "Assembly of supplied components", "Placement in the intended room"],
  },
  "smoke-detector-installation": {
    intro: "We install or replace compatible smoke detectors in accessible locations.",
    included: ["Existing detector and model review", "Mounting location and height check", "Fitting the agreed detector"],
  },
  "sofa-assembly": {
    intro: "We assemble sofas and sectionals in the arrangement you’ve chosen.",
    included: ["Section layout and orientation", "Assembly of the supplied fittings", "Connection of compatible sections"],
  },
  "sunjoy-gazebo-assembly": {
    intro: "We assemble your Sunjoy gazebo kit on a suitable prepared surface.",
    included: ["Model and parts review", "Site and fixing checks", "Assembly of the gazebo kit"],
  },
  "target-furniture-assembly": {
    intro: "We put together the Target furniture you’ve chosen for your home.",
    included: ["Bedroom and living room pieces", "Home office furniture", "Assembly and required fixing review"],
  },
  "trampoline-assembly": {
    intro: "We assemble your trampoline and fit the supplied enclosure or padding.",
    included: ["Frame assembly", "Jumping surface installation", "Supplied net and protective pads"],
  },
  "walmart-furniture-assembly": {
    intro: "We assemble your Walmart furniture in its intended room.",
    included: ["Beds, desks and dressers", "Shelving and storage pieces", "Review of parts and assembly status"],
  },
  "wardrobe-assembly": {
    intro: "We build your wardrobe around the chosen layout and door clearances.",
    included: ["Frame and door assembly", "Supplied shelves and fittings", "Review of wall restraint needs"],
  },
  "wayfair-furniture-assembly": {
    intro: "We put together Wayfair furniture from the exact item and configuration you ordered.",
    included: ["Bed, desk and storage assembly", "Parts and fitting checks", "Review of work already started"],
  },
  "weber-grill-assembly": {
    intro: "We assemble your Weber grill and its supplied accessories.",
    included: ["Grill model and fuel type review", "Assembly of the supplied components", "Location and clearance checks"],
  },
  "west-elm-furniture-assembly": {
    intro: "We assemble your West Elm furniture where you plan to use it.",
    included: ["Bedroom and living room pieces", "Tables and supplied components", "Layout and hardware review"],
  },
  "doors-window-screens": {
    intro: "We fix sticking doors, replace hardware and fit new mesh in sound screen frames.",
    included: ["Door movement and latch adjustments", "Locks, handles, hinges and seals", "Window screen mesh replacement"],
  },
  "deadbolt-installation": {
    estimate: { prompt: "Send a photo of the door from both sides, and tell us if there is already a hole for a deadbolt." },
    intro: "We fit mechanical deadbolts to suitable doors and frames.",
    included: ["Lock dimensions and fit review", "Deadbolt and strike fitting", "Locking and alignment check"],
  },
  "door-closer-installation": {
    intro: "We install or replace a mechanical closer on a compatible door.",
    included: ["Closer and bracket review", "Mounting on the door and frame", "Closing and clearance check"],
  },
  "door-handle-replacement": {
    intro: "We replace worn or mismatched knobs and levers on existing doors.",
    included: ["Handle function and size review", "Compatible hardware fitting", "Latch and handle check"],
  },
  "door-hinge-replacement": {
    intro: "We replace damaged or worn hinges on existing doors.",
    included: ["Hinge size and fixing pattern check", "Replacement of compatible hinges", "Door movement and fit check"],
  },
  "door-stop-installation": {
    intro: "We install a stop to keep an opening door clear of nearby surfaces.",
    included: ["Door swing and position review", "Fitting to a suitable surface", "Clearance check at full opening"],
  },
  "door-weatherstripping-replacement": {
    intro: "We replace worn or missing seals around an existing door.",
    included: ["Seal profile and gap check", "Fitting the matching weatherstrip", "Closing and compression check"],
  },
  "sticking-door-adjustment": {
    intro: "We check where your door catches and adjust the fit where possible.",
    included: ["Check for rubbing and gaps", "Hinge and latch alignment review", "Agreed adjustment and movement check"],
  },
  "window-screen-mesh-replacement": {
    intro: "We replace damaged window screen mesh while keeping a sound frame.",
    included: ["Frame and mesh compatibility check", "Worn mesh removal", "Fitting and securing the new screen"],
  },
  "drywall-repair": {
    estimate: { prompt: "One photo up close and one of the whole wall is enough to start." },
    intro: "Hole in the wall, a crack or ceiling damage? We patch it, match the texture and touch up the paint.",
    included: ["Holes from anchors, door handles and old TV mounts", "Dents, cracks and damaged ceiling spots",
      "Taping, sanding and a smooth finish", "Texture and paint, if you want them"],
  },
  "handyman-repairs": {
    intro: "We tackle wall repairs, interior finishes and mounting jobs around your home.",
    included: ["Drywall repairs and painting", "Flooring and baseboard installation", "Mirrors, pictures and shelves"],
  },
  "baseboard-installation": {
    intro: "We fit baseboards along the rooms or wall sections you choose.",
    included: ["Trim profile and measurements", "Corner and doorway cuts", "Fitting along the agreed wall sections"],
  },
  "bath-shower-caulking": {
    intro: "We renew cracked, loose or missing sealant around tubs and showers.",
    included: ["Joint condition and length review", "Preparation of suitable edges", "Fresh sealant at agreed joints"],
  },
  "blind-installation": {
    intro: "We install your blinds inside or outside the window opening.",
    included: ["Window and product fit review", "Bracket alignment and fitting", "Blind movement and clearance check"],
  },
  "curtain-rod-installation": {
    intro: "We install single or double curtain rods for one window or a group.",
    included: ["Height and spacing layout", "Bracket and support fitting", "Rod alignment across the opening"],
  },
  "house-number-installation": {
    intro: "We fit house numbers in a clear, readable arrangement.",
    included: ["Spacing and position layout", "Review of wall, post or mailbox", "Mounting the selected numbers"],
  },
  "interior-painting": {
    intro: "We paint selected interior surfaces in homes, apartments and workspaces.",
    included: ["Surface and finish review", "Agreed preparation and protection", "Painting of the selected areas"],
  },
  "laminate-lvp-installation": {
    intro: "We install laminate and luxury vinyl plank flooring over suitable prepared surfaces.",
    included: ["Floor condition and layout review", "Plank fitting and edge cuts", "Doorway and transition planning"],
  },
  "mailbox-installation": {
    intro: "We install a new or replacement mailbox on a suitable support.",
    included: ["Mailbox type and placement review", "Post or support check", "Fitting the box and hardware"],
  },
  "mirror-mounting": {
    intro: "We mount wall and bathroom mirrors using suitable supports.",
    included: ["Mirror size, weight and fitting review", "Height and position layout", "Secure mounting on a suitable wall"],
  },
  "picture-hanging": {
    intro: "We hang framed art, canvases and gallery walls.",
    included: ["Position and spacing layout", "Wall and hanger checks", "Hanging and alignment of each piece"],
  },
  "shelf-installation": {
    intro: "We fit display and storage shelves to suitable walls.",
    included: ["Shelf position and spacing", "Load and wall support review", "Bracket and shelf installation"],
  },
  "kitchen-bathroom-fittings": {
    intro: "We fit kitchen and bathroom hardware, accessories and compatible appliances.",
    included: ["Cabinet hardware and adjustments", "Bathroom accessory mounting", "Appliance fit and installation"],
  },
  "bathroom-accessory-mounting": {
    intro: "We fit towel bars, paper holders and robe hooks in your bathroom.",
    included: ["Accessory position and spacing", "Surface and support checks", "Mounting and alignment"],
  },
  "cabinet-handle-replacement": {
    intro: "We update existing kitchen and bathroom cabinets with compatible knobs and pulls.",
    included: ["Hole spacing and hardware review", "Existing handle removal", "Fitting the new knobs or pulls"],
  },
  "cabinet-hinge-adjustment": {
    intro: "We adjust existing cabinet doors to address rubbing and uneven gaps.",
    included: ["Hinge condition and adjustment check", "Door alignment within available range", "Closing and clearance check"],
  },
  "dishwasher-installation": {
    intro: "We fit compatible dishwashers in suitable kitchen openings.",
    included: ["Model and opening checks", "Existing connection review", "Installation and securing the unit"],
  },
  "over-the-range-microwave-installation": {
    intro: "We install over-the-range microwaves where the cabinet and wall can support them.",
    included: ["Clearance and cabinet review", "Power and ventilation checks", "Bracket and microwave mounting"],
  },
  "range-hood-installation": {
    intro: "We install or replace a compatible kitchen range hood.",
    included: ["Hood dimensions and clearances", "Existing ventilation and power review", "Fitting to suitable supports"],
  },
  "shower-curtain-rod-installation": {
    intro: "We fit tension and bracket-mounted shower rods to suitable openings.",
    included: ["Opening and rod size review", "Height and curtain clearance", "Rod fitting and support check"],
  },
  "outdoor-repairs-installations": {
    intro: "We repair existing fences, decks and gates and handle small outdoor installations.",
    included: ["Fence, gate and deck repairs", "Mailbox and house number fitting", "Small debris removal by agreement"],
  },
  "christmas-light-installation": {
    intro: "We hang your Christmas lights in accessible areas around your home.",
    included: ["Display layout and access check", "Suitable attachment points", "Hanging your supplied lights"],
  },
  "deck-repair-painting-staining": {
    estimate: { prompt: "Tell us which boards, stairs or railings are bad and whether you want the whole deck finished. One wide photo and one close-up help." },
    intro: "Loose boards, worn stairs or peeling stain? We fix the deck first, then stain or paint it.",
    included: ["Loose, cracked and worn boards", "Steps and railings", "Surface prep before the new finish", "Staining or painting"],
  },
  "fence-repair": {
    intro: "We assess and repair loose, damaged or leaning fence sections.",
    included: ["Damage and support review", "Repair of agreed sections", "Check of affected fixings"],
  },
  "gate-repair": {
    intro: "We adjust and repair existing manual gates that drag, sag or won’t latch.",
    included: ["Gate frame and support checks", "Hinge and latch adjustments", "Opening and closing check"],
  },
  "small-debris-removal": {
    intro: "We collect small amounts of debris after reviewing the materials and access.",
    included: ["Material and quantity review", "Access and loading plan", "Removal of the agreed items"],
  },
  "plumbing-fixtures": {
    intro: "We repair and replace selected fixtures in kitchens and bathrooms.",
    included: ["Faucet and showerhead replacement", "Toilet and sink drain repairs", "Compatible fixture installation"],
  },
  "bidet-attachment-installation": {
    intro: "We fit bidet attachments or electric seats to compatible toilets.",
    included: ["Seat and bowl fit check", "Water supply and access review", "Attachment or seat installation"],
  },
  "faucet-replacement": {
    estimate: { prompt: "Send a photo of the faucet, one of the pipes under the sink and a link to the new faucet if you have it." },
    intro: "Old faucet dripping, loose or just worn out? We take it out and put in the new one.",
    included: ["Kitchen and bathroom sink faucets", "Removal of the old faucet", "New faucet connected and checked for leaks",
      "Sprayer, soap dispenser or drain, if you order them"],
  },
  "garbage-disposal-installation": {
    estimate: { prompt: "Send one photo of everything under the sink and the model of the new disposal if you have it." },
    intro: "Disposal humming, leaking or dead? We take out the old one and install a new one under your sink.",
    included: ["Replacement of an old disposal", "A first disposal, if your sink, drain and power are ready",
      "Drain and dishwasher connections", "Old unit hauled away, if you order it"],
  },
  "showerhead-replacement": {
    intro: "We fit fixed, handheld and combination showerheads.",
    included: ["Product and shower arm check", "Fitting compatible parts", "Connection and flow check"],
  },
  "sink-drains-minor-clogs": {
    intro: "We assess minor sink clogs, slow drainage and visible leaks under the sink.",
    included: ["Drainage and symptom review", "Visible connection checks", "Agreed minor clog or leak work"],
  },
  "toilet-repair-replacement": {
    estimate: { prompt: "Tell us what the toilet does, and send a photo of it and of the floor around it." },
    intro: "Toilet running, leaking or loose? We fix it, or take it out and install a new one.",
    included: ["Tanks that keep running or refilling", "Loose toilets and leaks at the base",
      "Replacement with your new toilet", "Several bathrooms in one visit"],
  },
  "toilet-unclogging": {
    intro: "We clear typical blockages affecting a single toilet.",
    included: ["Review of flushing symptoms", "Single-toilet clog clearing", "Check for signs of wider drainage issues"],
  },
  "under-sink-reverse-osmosis-installation": {
    intro: "We fit compatible reverse osmosis systems in the space below your kitchen sink.",
    included: ["System and cabinet fit check", "Water and drain connection review", "Under-sink equipment installation"],
  },
  "vanity-installation": {
    intro: "We fit bathroom vanities after checking the cabinet, sink and top together.",
    included: ["Dimensions and access review", "Existing plumbing layout check", "Fitting the agreed vanity components"],
  },
  "property-maintenance": {
    intro: "We handle repair lists for homes, rental properties, offices and shops.",
    included: ["Individual maintenance visits", "Rental turnover repairs", "Office painting and mounting work"],
  },
  "office-painting": {
    intro: "We paint agreed office surfaces around your workspace and access needs.",
    included: ["Surface and condition checks", "Preparation of selected areas", "Painting to the agreed finish"],
  },
  "office-shelving-signs-boards": {
    intro: "We mount your shelves, signs and boards on suitable workplace walls.",
    included: ["Layout and fixing checks", "Shelves and non-illuminated signs", "Whiteboards and display boards"],
  },
  "office-shop-repairs": {
    intro: "We handle repair lists for offices and shops, with access planned around your business.",
    included: ["Selected wall repairs", "Hardware adjustments", "Mounting and fixing repairs"],
  },
  "recurring-property-maintenance": {
    intro: "We take care of your home or rental repair list in one visit, or regularly under a contract.",
    included: ["Task list and priority review", "Room-by-room access planning", "Work agreed before we start"],
  },
  "rental-turnover-repairs": {
    intro: "We handle selected repairs between tenants, room by room.",
    included: ["Wall repairs and paint touch-ups", "Loose cabinet hardware", "Access and repair priorities"],
  },
  "renovation-property-improvements": {
    intro: "We coordinate agreed improvements across one room or several areas.",
    included: ["Wall preparation and painting", "Flooring and interior doors", "Selected deck and fence finishes"],
  },
  "fence-painting": {
    intro: "We prepare and paint suitable fence surfaces after checking their condition.",
    included: ["Existing coating and access review", "Agreed surface preparation", "Painting selected fence sections"],
  },
  "interior-door-installation": {
    intro: "We fit interior doors to suitable bedroom, bathroom and office openings.",
    included: ["Opening and frame review", "Swing and hardware planning", "Door fitting and clearance check"],
  },
  "office-renovation": {
    intro: "We bring selected office improvements together in one plan.",
    included: ["Workspace and access review", "Wall preparation and painting", "Flooring and finish work as agreed"],
  },
  "selective-demolition": {
    intro: "We remove selected fixtures, built-ins and nonstructural finishes.",
    included: ["Removal list and site review", "Identification of what stays", "Agreed nonstructural removal"],
  },
  "wall-texture-finishing": {
    intro: "We finish wall surfaces and blend texture around repaired areas.",
    included: ["Existing texture and edge review", "Surface preparation", "Agreed texture and finishing"],
  },
  "tv-entertainment-setup": {
    intro: "We mount TVs and plan the shelves, soundbar and cable route around your screen.",
    included: ["TV and bracket installation", "Soundbar mounting and cable planning", "Mantels and floating shelves"],
  },
  "cable-concealment-soundbar-installation": {
    intro: "We mount soundbars and plan cable concealment around your TV.",
    included: ["Mount and soundbar compatibility", "Bracket fitting and clearance", "Agreed cable routing"],
  },
  "mantel-floating-shelf-installation": {
    intro: "We fit your mantel or floating shelves to suitable wall supports.",
    included: ["Position, size and load review", "Wall structure and fixing checks", "Mounting and alignment"],
  },
  "tv-mounting-in-the-denver-area": {
    // Preserve the planning link shared before the template change.
    estimate: {
      id: "gh-tv-planner-title",
      prompt: "Tell us the TV size or model and what the wall is made of. A photo of the whole wall helps a lot.",
    },
    intro: "We mount your TV on drywall, brick, stone or tile. Use your own mount or ask us for one.",
    included: ["Fixed, tilting and full-motion mounts", "One TV or several in the same visit",
      "The right height for your sofa or bed", "Soundbar, shelf and cable options"],
  },
  "lg-tv-mounting": {
    intro: "We mount LG TVs with clearance for the screen, ports and cables.",
    included: ["LG model and bracket review", "Wall clearance and port access", "Screen mounting and alignment"],
  },
  "samsung-tv-mounting": {
    intro: "We mount Samsung TVs, including compatible Frame models, around your room layout.",
    included: ["TV and mount compatibility", "One Connect routing review if needed", "Screen positioning and mounting"],
  },
  "sanus-tv-mount-installation": {
    intro: "We fit your SANUS mount to a suitable wall and compatible TV.",
    included: ["TV and SANUS model review", "Clearance for tilt or swivel", "Bracket fitting and alignment"],
  },
  "sony-bravia-tv-mounting": {
    intro: "We mount Sony BRAVIA TVs using the instructions for your specific model.",
    included: ["BRAVIA fittings and hardware review", "Wall clearance and port access", "TV mounting and alignment"],
  },
  "tcl-tv-mounting": {
    intro: "We mount TCL TVs with the right bracket, fixing points and viewing height.",
    included: ["TCL model and VESA pattern check", "Mount capacity and screw review", "Screen placement and fitting"],
  },
};

// The first screen should answer the local request even with the longer notes closed.
const localBriefs: Record<string, ServiceBrief> = {
  "/services/service-areas/centennial/deck-repair-painting-staining/": {
    intro: "Show us the worn finish and any loose boards so we can plan repairs before staining.",
    included: ["Damaged board review", "Surface prep and sanding options", "Stain or paint selection"],
  },
  "/services/service-areas/centennial/drywall-repair/": {
    intro: "Tell us the size of the hole and whether you want the patch ready for paint or painted.",
    included: ["Wall and dry ceiling patches", "Corner and edge repair", "Texture and paint options"],
  },
  "/services/service-areas/centennial/gazebo-pergola-assembly/": {
    intro: "Send the kit model and patio dimensions so we can check the base, access and anchor points.",
    included: ["Parts and layout review", "Assembly on a prepared base", "Anchoring requirements review"],
  },
  "/services/service-areas/centennial/laminate-lvp-installation/": {
    intro: "Replacing flooring in adjoining rooms? Mark the doorways and show us the floor underneath.",
    included: ["Room and subfloor review", "Laminate or vinyl plank layout", "Doorways, transitions and trim"],
  },
  "/services/service-areas/centennial/mantel-floating-shelf-installation/": {
    intro: "For a shelf above a fireplace, send the fireplace model, wall finish and mantel depth.",
    included: ["Fireplace clearance review", "Bracket and wall support checks", "Leveling and mounting"],
  },
  "/services/service-areas/centennial/recurring-property-maintenance/": {
    intro: "Group the small repairs you need most into one visit. Start with your top three priorities.",
    included: ["Door and hardware adjustments", "Minor wall patches", "A one-time repair list"],
  },
  "/services/service-areas/centennial/rental-turnover-repairs/": {
    intro: "Share your move-out checklist and the date the next tenant needs the keys.",
    included: ["Access and deadline review", "Wall patches and paint touch-ups", "Door and hardware fixes"],
  },
  "/services/service-areas/centennial/selective-demolition/": {
    intro: "Mark the cabinets or trim to remove and the floors, walls and fixtures you want to keep.",
    included: ["Small nonstructural removals", "Protection for nearby finishes", "Debris removal options"],
  },
  "/services/service-areas/centennial/vanity-installation/": {
    intro: "Show us the new cabinet and existing pipes so we can check drawer and drain clearance.",
    included: ["Cabinet, sink and top fit", "Old vanity removal options", "Positioning and fastening"],
  },
  "/services/service-areas/greenwood-village/mantel-floating-shelf-installation/": {
    intro: "Tell us what each shelf will hold and share the wall width and bracket details.",
    included: ["Home or office shelf layout", "Load and support review", "Shelf or mantel mounting"],
  },
};

export function serviceBrief(path: string): ServiceBrief {
  const brief = localBriefs[path] ?? briefs[path.split("/").at(-2)!];
  if (!brief) throw new Error("Missing service introduction for " + path);
  return brief;
}

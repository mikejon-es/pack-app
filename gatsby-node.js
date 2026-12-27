const fetch = global.fetch; 
const ICAL = require('ical.js');
const { parse } = require('csv-parse/sync');

// 1. Explicitly define the database structure so GraphQL cannot fail
exports.createSchemaCustomization = ({ actions }) => {
  const { createTypes } = actions;
  const typeDefs = `
    type PackLink implements Node {
      title: String
      description: String
      category: String
      linkurl: String
      imageurl: String
      position: Int
    }
    type ChecklistLink implements Node {
      title: String
      description: String
      category: String
      linkurl: String
      imageurl: String
      position: Int
    }
    type Den implements Node {
      den: String
      grade: String
      day: String
      time: String
      leader: String
      contact: String
      logourl: String
      location: String
      skip: String
      position: Int
    }
    type PackEvent implements Node {
      summary: String
      description: String
      location: String
      startDate: Date
    }
  `;
  createTypes(typeDefs);
};

exports.sourceNodes = async ({ actions, createNodeId, createContentDigest }) => {
  const { createNode } = actions;

  // ==========================================
  // 1. ROBUST GOOGLE SHEETS FETCH CODE
  // ==========================================
  const csvUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSPDJ2oMESLWXVt9aOVEmrt8jY_foztMpuVLBY400VupliH8oZ5YBLuaUzd1vS-xmL7x8nvKdF8Tsl1/pub?output=csv";
  try {
    const response = await fetch(csvUrl);
    const text = await response.text();
    
    // Parse using automatic delimiter detection fallback
    const records = parse(text, {
      columns: ['title', 'description', 'category', 'linkurl', 'imageurl'],
      from_line: 2, 
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true // Prevents crashing if a row has missing data
    });

    records.forEach((row, i) => {
      // Fallback object to ensure no keys are undefined
      const cleanRow = {
        title: row.title || "",
        description: row.description || "",
        category: row.category || "",
        linkurl: row.linkurl || "",
        imageurl: row.imageurl || "",
        position: i // Sheet row order; cached builds do not preserve it
      };

      const nodeMeta = {
        id: createNodeId(`pack-link-${i}`),
        parent: null,
        children: [],
        internal: {
          type: `PackLink`,
          contentDigest: createContentDigest(cleanRow),
        },
      };
      createNode({ ...cleanRow, ...nodeMeta });
    });

    console.log(`Successfully forced schema mapping for ${records.length} dashboard rows.`);
  } catch (error) {
    console.error("Failed fetching spreadsheet data natively:", error);
  }

  // ==========================================
  // 2. NEW SCOUT CHECKLIST SHEET FETCH CODE
  // ==========================================
  const checklistCsvUrl = "https://docs.google.com/spreadsheets/d/1lDdUvKYQ4SXJ2it3R7N6BK-4cAmqubiug5twFm_aqN8/export?format=csv&gid=2088720564";
  try {
    const response = await fetch(checklistCsvUrl);
    const text = await response.text();

    const records = parse(text, {
      columns: ['title', 'description', 'category', 'linkurl', 'imageurl'],
      from_line: 2,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true
    });

    records.forEach((row, i) => {
      const cleanRow = {
        title: row.title || "",
        description: row.description || "",
        category: row.category || "",
        linkurl: row.linkurl || "",
        imageurl: row.imageurl || "",
        position: i // Sheet row order; cached builds do not preserve it
      };

      const nodeMeta = {
        id: createNodeId(`checklist-link-${i}`),
        parent: null,
        children: [],
        internal: {
          type: `ChecklistLink`,
          contentDigest: createContentDigest(cleanRow),
        },
      };
      createNode({ ...cleanRow, ...nodeMeta });
    });

    console.log(`Successfully mapped ${records.length} new scout checklist rows.`);
  } catch (error) {
    console.error("Failed fetching new scout checklist sheet:", error);
  }

  // ==========================================
  // 3. DENS SHEET FETCH CODE
  // ==========================================
  const densCsvUrl = "https://docs.google.com/spreadsheets/d/1lDdUvKYQ4SXJ2it3R7N6BK-4cAmqubiug5twFm_aqN8/export?format=csv&gid=680083659";
  try {
    const response = await fetch(densCsvUrl);
    if (!response.ok) throw new Error(`Dens sheet status: ${response.status}`);
    const text = await response.text();

    // Columns are matched by header name, so they can be reordered in the sheet
    const records = parse(text, {
      columns: (header) => header.map((name) => name.trim().toLowerCase()),
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true
    }).filter((row) => row.den);

    records.forEach((row, i) => {
      const cleanRow = {
        den: row.den,
        grade: row.grade || "",
        day: row.day || "",
        time: row.time || "",
        leader: row.leader || "",
        contact: row.contact || "",
        logourl: row.logourl || "",
        location: row.location || "",
        skip: row.skip || "",
        position: i
      };

      createNode({
        ...cleanRow,
        id: createNodeId(`den-${i}`),
        parent: null,
        children: [],
        internal: {
          type: `Den`,
          contentDigest: createContentDigest(cleanRow),
        },
      });
    });

    console.log(`Successfully mapped ${records.length} dens.`);
  } catch (error) {
    console.error("Failed fetching dens sheet:", error);
  }

  // ==========================================
  // 4. ICS CALENDAR FETCH CODE
  // ==========================================
  const icsUrl = "https://api.scouting.org/advancements/events/calendar/65676"; 
  try {
    const res = await fetch(icsUrl);
    if (!res.ok) throw new Error(`Scoutbook API status: ${res.status}`);
    
    const icsText = await res.text();
    const jcalData = ICAL.parse(icsText);
    const comp = new ICAL.Component(jcalData);
    const vevents = comp.getAllSubcomponents('vevent');

    const now = new Date();
    let nodeCount = 0;

    vevents.forEach((vevent, index) => {
      const event = new ICAL.Event(vevent);
      const rawDateStr = vevent.getFirstPropertyValue('dtstart');
      if (!rawDateStr) return;

      const eventStartDate = new Date(rawDateStr);
      
      if (eventStartDate >= now) {
        nodeCount++;
        const eventData = {
          summary: event.summary || "Pack Event",
          description: event.description || "",
          location: event.location || "Scheduled Event Area",
          startDate: eventStartDate.toISOString(),
        };

        createNode({
          ...eventData,
          id: createNodeId(`pack-event-${index}`),
          parent: null,
          children: [],
          internal: {
            type: `PackEvent`,
            contentDigest: createContentDigest(eventData),
          },
        });
      }
    });
    console.log(`Successfully mapped ${nodeCount} future pack events to GraphQL.`);
  } catch (error) {
    console.error("❌ CRITICAL CALENDAR BUILD ERROR:", error.message);
  }
};
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./db");
const verifyToken = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");

const app = express();
//notification simulation, logs email details to terminal
function sendEmailNotification(to, subject, message) {
  console.log("EMAIL SENT");
  console.log("To:", to);
  console.log("Subject:", subject);
  console.log("Message:", message);
}

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

/* REGISTER ROUTE */
app.post("/register", async (req, res) => {
  const {
    first_name,
    surname,
    email,
    password,
    fitness_goal,
    preferred_time,
    experience_level,
  } = req.body;

  if (
    !first_name ||
    !surname ||
    !email ||
    !password ||
    !fitness_goal ||
    !preferred_time ||
    !experience_level
  ) {
    return res.status(400).json({
      message: "All fields required",
    });
  }

  db.query(
    "SELECT id FROM users WHERE email = ?",
    [email],
    async (err, results) => {
      if (err) return res.status(500).json({ message: "Database error" });

      if (results.length > 0) {
        return res.status(409).json({ message: "Email already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        `
        INSERT INTO users
        (
          first_name,
          surname,
          email,
          password,
          role,
          fitness_goal,
          preferred_time,
          experience_level
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          first_name,
          surname,
          email,
          hashedPassword,
          "member",
          fitness_goal,
          preferred_time,
          experience_level,
        ],
        (err) => {
          if (err)
            return res.status(500).json({ message: "Registration failed" });

          res.status(201).json({ message: "User registered successfully" });
        }
      );
    }
  );
});

/* LOGIN ROUTE */
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, results) => {
      if (err) return res.status(500).json({ message: "Database error" });

      if (results.length === 0) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const user = results[0];
      const match = await bcrypt.compare(password, user.password);

      if (!match)
        return res.status(401).json({ message: "Invalid credentials" });

      const token = jwt.sign(
        {
          id: user.id,
          first_name: user.first_name,
          surname: user.surname,
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      res.json({ token });
    }
  );
});

/* GET PROFILE */
app.get("/profile", verifyToken, (req, res) => {
  const query = `
    SELECT
      id,
      first_name,
      surname,
      email,
      role,
      fitness_goal,
      preferred_time,
      experience_level

    FROM users
    WHERE id = ?
  `;

  db.query(query, [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch profile",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json(results[0]);
  });
});

/* UPDATE PREFERENCES */
app.put("/profile/preferences", verifyToken, (req, res) => {
  const { fitness_goal, preferred_time, experience_level } = req.body;

  const query = `
      UPDATE users
      SET
        fitness_goal = ?,
        preferred_time = ?,
        experience_level = ?
      WHERE id = ?
    `;

  db.query(
    query,
    [fitness_goal, preferred_time, experience_level, req.user.id],
    (err) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to update preferences",
        });
      }

      res.json({
        message: "Preferences updated successfully",
      });
    }
  );
});

/* CLASSES */
app.get("/classes", (req, res) => {
  const query = `
    SELECT c.*, u.first_name, u.surname
    FROM class c
    JOIN users u ON c.coach_id = u.id
    ORDER BY c.start_time ASC
  `;

  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: "Error fetching classes" });
    res.json(results);
  });
});

/* CLASS DETAILS */
app.get("/classes/:id", (req, res) => {
  const classId = req.params.id;

  const query = `
    SELECT 
      c.*,
      u.first_name,
      u.surname,
      (
        SELECT COUNT(*) FROM booking 
        WHERE class_id = c.class_id AND status = 'CONFIRMED'
      ) AS confirmed_count
    FROM class c
    JOIN users u ON c.coach_id = u.id
    WHERE c.class_id = ?
  `;

  db.query(query, [classId], (err, results) => {
    if (err) return res.status(500).json({ message: "Error" });
    if (results.length === 0)
      return res.status(404).json({ message: "Not found" });

    const data = results[0];

    res.json({
      ...data,
      remaining_spots: data.max_capacity - data.confirmed_count,
      is_full: data.confirmed_count >= data.max_capacity,
    });
  });
});

/* BOOK CLASS */
app.post("/bookings", verifyToken, (req, res) => {
  const userId = req.user.id;
  const { class_id } = req.body;

  // prevent duplicate bookings and waitlist entries
  const checkQuery = `
    SELECT * FROM booking 
    WHERE user_id = ? AND class_id = ? AND status IN ('CONFIRMED','WAITLIST')
  `;

  db.query(checkQuery, [userId, class_id], (err, results) => {
    if (results.length > 0) {
      return res.status(409).json({ message: "Already booked or waitlisted" });
    }

    const capacityQuery = `
      SELECT max_capacity, start_time,
        (SELECT COUNT(*) FROM booking WHERE class_id = ? AND status = 'CONFIRMED') AS count
      FROM class WHERE class_id = ?
    `;

    db.query(capacityQuery, [class_id, class_id], (err, cap) => {
      const c = cap[0];

      if (!c) {
        return res.status(404).json({ message: "Class not found" });
      }

      if (new Date(c.start_time) < new Date()) {
        return res
          .status(400)
          .json({ message: "Cannot book a class that has already started" });
      }

      const newStatus = c.count >= c.max_capacity ? "WAITLIST" : "CONFIRMED";

      // if a cancelled booking exists, update it instead of inserting
      db.query(
        `SELECT booking_id FROM booking WHERE user_id = ? AND class_id = ? AND status = 'CANCELLED'`,
        [userId, class_id],
        (err, cancelled) => {
          if (cancelled.length > 0) {
            db.query(
              `UPDATE booking SET status = ? WHERE booking_id = ?`,
              [newStatus, cancelled[0].booking_id],
              () => {
                sendEmailNotification(req.user.email, newStatus === "CONFIRMED" ? "Booking Confirmed" : "Waitlist Added", newStatus === "CONFIRMED" ? "Your gym class booking is confirmed." : "You have been added to the class waitlist.");
                res.json({ message: newStatus === "CONFIRMED" ? "Booked successfully!" : "You've been added to the waitlist!", status: newStatus });
              }
            );
            return;
          }

          db.query(
            `INSERT INTO booking (user_id,class_id,status) VALUES (?,?,?)`,
            [userId, class_id, newStatus],
            () => {
              sendEmailNotification(req.user.email, newStatus === "CONFIRMED" ? "Booking Confirmed" : "Waitlist Added", newStatus === "CONFIRMED" ? "Your gym class booking is confirmed." : "You have been added to the class waitlist.");
              res.json({ message: newStatus === "CONFIRMED" ? "Booked successfully!" : "You've been added to the waitlist!", status: newStatus });
            }
          );
        }
      );
    });
  });
});

/* VIEW BOOKINGS */
app.get("/my-bookings", verifyToken, (req, res) => {
  const query = `
    SELECT
      b.booking_id,
      b.status,
      b.rating,

      c.class_id,
      c.class_name,
      c.start_time,
      c.duration_minutes,

      u.first_name AS coach_first_name,
      u.surname AS coach_surname

    FROM booking b

    JOIN class c
      ON b.class_id = c.class_id

    JOIN users u
      ON c.coach_id = u.id

    WHERE b.user_id = ?

    ORDER BY c.start_time ASC
  `;

  db.query(query, [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch bookings",
      });
    }

    res.json(results);
  });
});

/* CANCEL BOOKING */
app.delete("/bookings/:id", verifyToken, (req, res) => {
  const bookingId = req.params.id;
  //find class linked to booking
  db.query(
    `SELECT class_id FROM booking
     WHERE booking_id = ? AND user_id = ? AND status = 'CONFIRMED'`,
    [bookingId, req.user.id],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: "Database error" });
      }

      if (results.length === 0) {
        return res
          .status(404)
          .json({ message: "Booking not found or already cancelled" });
      }

      const classId = results[0].class_id;
      //cancel booking
      db.query(
        `DELETE FROM booking
         WHERE booking_id = ? AND user_id = ?`,
        [bookingId, req.user.id],
        (err) => {
          if (err) {
            return res
              .status(500)
              .json({ message: "Failed to cancel booking" });
          }

          db.query(
            `SELECT b.booking_id, u.email
             FROM booking b
             JOIN users u ON b.user_id = u.id
             WHERE b.class_id = ? AND b.status = 'WAITLIST'
             ORDER BY b.booking_id ASC
             LIMIT 1`,
            [classId],
            (err, waitlist) => {
              if (err) {
                return res
                  .status(500)
                  .json({ message: "Cancelled but waitlist check failed" });
              }
              //promote first waitlisted person
              if (waitlist.length === 0) {
                return res.json({ message: "Booking cancelled" });
              }

              db.query(
                `UPDATE booking SET status = 'CONFIRMED'
                 WHERE booking_id = ?`,
                [waitlist[0].booking_id],
                (err) => {
                  if (err) {
                    return res.status(500).json({
                      message: "Cancelled but waitlist update failed",
                    });
                  }
                  sendEmailNotification(
                    waitlist[0].email,
                    "Waitlist update",
                    "You have been moved from the waitlist and your booking is now confirmed."
                  );
                  res.json({
                    message: "Booking cancelled and waitlist updated",
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

/* RATE CLASS */
app.post("/bookings/:id/rate", verifyToken, (req, res) => {
  const { rating } = req.body;
  const bookingId = req.params.id;

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Invalid rating" });
  }

  const query = `
    SELECT b.*, c.start_time
    FROM booking b
    JOIN class c ON b.class_id = c.class_id
    WHERE b.booking_id = ? AND b.user_id = ?
  `;

  db.query(query, [bookingId, req.user.id], (err, results) => {
    if (results.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const booking = results[0];

    // prevent double rating
    if (booking.rating !== null) {
      return res.status(400).json({ message: "Already rated" });
    }

    // ensure class finished
    if (new Date(booking.start_time) > new Date()) {
      return res.status(400).json({ message: "Class not finished yet" });
    }

    db.query(
      "UPDATE booking SET rating=? WHERE booking_id=?",
      [rating, bookingId],
      () => res.json({ message: "Rating submitted" })
    );
  });
});

/* FACILITIES */
app.get("/facilities", (req, res) => {
  console.log("Facilities route hit");

  const query = `
    SELECT *
    FROM facility
    ORDER BY facility_id ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.log("FACILITIES SQL ERROR:");
      console.log(err);

      return res.status(500).json({
        message: "Failed to fetch facilities",
        error: err.message,
      });
    }

    console.log("Facilities fetched successfully");

    res.json(results);
  });
});

/* MEMBERSHIPS */
app.get("/memberships", (req, res) => {
  console.log("Memberships route hit");

  const query = `
    SELECT 
      m.*,
      mf.feature_text,
      mf.included
    FROM membership m
    LEFT JOIN membership_feature mf
      ON m.membership_id = mf.membership_id
    ORDER BY m.membership_id ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.log("MEMBERSHIPS SQL ERROR:");
      console.log(err);

      return res.status(500).json({
        message: "Failed to fetch memberships",
        error: err.message,
      });
    }

    const memberships = {};

    results.forEach((row) => {
      if (!memberships[row.membership_id]) {
        memberships[row.membership_id] = {
          id: row.membership_id,
          name: row.name,
          price: row.price,
          period: row.period,
          tagline: row.tagline,
          highlight: !!row.highlight,
          features: [],
          excluded: [],
        };
      }

      if (row.feature_text) {
        if (row.included) {
          memberships[row.membership_id].features.push(row.feature_text);
        } else {
          memberships[row.membership_id].excluded.push(row.feature_text);
        }
      }
    });

    console.log("Memberships fetched successfully");

    res.json(Object.values(memberships));
  });
});

/* LEAVE WAITLIST */
app.delete("/waitlist/:classId", verifyToken, (req, res) => {
  const classId = req.params.classId;

  const query = `
    DELETE FROM booking
    WHERE user_id = ?
    AND class_id = ?
    AND status = 'WAITLIST'
  `;

  db.query(query, [req.user.id, classId], (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to leave waitlist",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Waitlist entry not found",
      });
    }

    res.json({
      message: "Left waitlist successfully",
    });
  });
});

/* COACH CLASSES */
app.get("/coach/classes", verifyToken, authorizeRoles("coach"), (req, res) => {
  const query = `
      SELECT
        c.class_id,
        c.class_name,
        c.class_type,
        c.description,
        c.start_time,
        c.duration_minutes,
        c.max_capacity
      FROM class c
      WHERE c.coach_id = ?
      ORDER BY c.start_time ASC
    `;

  db.query(query, [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch coach classes",
      });
    }

    res.json(results);
  });
});

/* CREATE CLASS */
app.post("/coach/classes", verifyToken, authorizeRoles("coach"), (req, res) => {
  const {
    class_name,
    class_type,
    description,
    start_time,
    duration_minutes,
    max_capacity,
  } = req.body;

  const query = `
      INSERT INTO class
      (
        class_name,
        class_type,
        description,
        coach_id,
        start_time,
        duration_minutes,
        max_capacity
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

  db.query(
    query,
    [
      class_name,
      class_type,
      description,
      req.user.id,
      start_time,
      duration_minutes,
      max_capacity,
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to create class",
        });
      }

      res.status(201).json({
        message: "Class created successfully",
        class_id: result.insertId,
      });
    }
  );
});

/* UPDATE CLASS */
app.put(
  "/coach/classes/:id",
  verifyToken,
  authorizeRoles("coach"),
  (req, res) => {
    const classId = req.params.id;

    const {
      class_name,
      class_type,
      description,
      start_time,
      duration_minutes,
      max_capacity,
    } = req.body;

    // ensure coach owns class before any chnages are made
    const checkQuery = `
      SELECT *
      FROM class
      WHERE class_id = ?
      AND coach_id = ?
    `;

    db.query(checkQuery, [classId, req.user.id], (err, results) => {
      if (err) {
        return res.status(500).json({
          message: "Database error",
        });
      }

      if (results.length === 0) {
        return res.status(403).json({
          message: "You can only edit your own classes",
        });
      }

      const updateQuery = `
          UPDATE class
          SET
            class_name = ?,
            class_type = ?,
            description = ?,
            start_time = ?,
            duration_minutes = ?,
            max_capacity = ?
          WHERE class_id = ?
        `;

      db.query(
        updateQuery,
        [
          class_name,
          class_type,
          description,
          start_time,
          duration_minutes,
          max_capacity,
          classId,
        ],
        (err) => {
          if (err) {
            return res.status(500).json({
              message: "Failed to update class",
            });
          }

          res.json({
            message: "Class updated successfully",
          });
        }
      );
    });
  }
);

/* VIEW CLASS ATTENDEES */
app.get(
  "/coach/classes/:id/attendees",
  verifyToken,
  authorizeRoles("coach"),
  (req, res) => {
    const classId = req.params.id;

    // ensure coach owns class before fetching attendees
    const classQuery = `
      SELECT *
      FROM class
      WHERE class_id = ?
      AND coach_id = ?
    `;

    db.query(classQuery, [classId, req.user.id], (err, classResults) => {
      if (err) {
        return res.status(500).json({
          message: "Database error",
        });
      }

      if (classResults.length === 0) {
        return res.status(403).json({
          message: "You can only view attendees for your own classes",
        });
      }

      const attendeeQuery = `
          SELECT
            u.id,
            u.first_name,
            u.surname,
            u.email,
            b.status,
            b.rating
          FROM booking b
          JOIN users u
            ON b.user_id = u.id
          WHERE b.class_id = ?
          ORDER BY b.status ASC
        `;

      db.query(attendeeQuery, [classId], (err, attendees) => {
        if (err) {
          return res.status(500).json({
            message: "Failed to fetch attendees",
          });
        }

        res.json(attendees);
      });
    });
  }
);

/* DELETE CLASS */

app.delete(
  "/coach/classes/:id",
  verifyToken,
  authorizeRoles("coach"),
  (req, res) => {
    const classId = req.params.id;

    // ensure coach owns class
    const checkQuery = `
      SELECT *
      FROM class
      WHERE class_id = ?
      AND coach_id = ?
    `;

    db.query(checkQuery, [classId, req.user.id], (err, results) => {
      if (err) {
        return res.status(500).json({
          message: "Database error",
        });
      }

      if (results.length === 0) {
        return res.status(403).json({
          message: "You can only delete your own classes",
        });
      }

      // delete related bookings first
      const deleteBookingsQuery = `
          DELETE FROM booking
          WHERE class_id = ?
        `;

      db.query(deleteBookingsQuery, [classId], (err) => {
        if (err) {
          return res.status(500).json({
            message: "Failed to delete bookings",
          });
        }

        // now delete class
        const deleteClassQuery = `
              DELETE FROM class
              WHERE class_id = ?
            `;

        db.query(deleteClassQuery, [classId], (err) => {
          if (err) {
            return res.status(500).json({
              message: "Failed to delete class",
            });
          }

          res.json({
            message: "Class deleted successfully",
          });
        });
      });
    });
  }
);

/* COACH CLASS RATINGS */
app.get(
  "/coach/class-ratings",
  verifyToken,
  authorizeRoles("coach"),
  (req, res) => {
    const query = `
      SELECT
        c.class_id,
        c.class_name,
        c.class_type,

        COUNT(b.rating) AS total_ratings,

        ROUND(AVG(b.rating), 1) AS average_rating

      FROM class c

      LEFT JOIN booking b
        ON c.class_id = b.class_id

      WHERE c.coach_id = ?
      AND b.rating IS NOT NULL

      GROUP BY
        c.class_id,
        c.class_name,
        c.class_type

      ORDER BY average_rating DESC
    `;

    db.query(query, [req.user.id], (err, results) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to fetch class ratings",
        });
      }

      res.json(results);
    });
  }
);

/* PERSONALISED RECOMMENDATIONS */
app.get("/recommendations", verifyToken, (req, res) => {
  const userId = req.user.id;

  // Get user preferences
  const userQuery = `
      SELECT
        fitness_goal,
        preferred_time,
        experience_level
      FROM users
      WHERE id = ?
    `;

  db.query(userQuery, [userId], (err, userResults) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch user preferences",
      });
    }

    if (userResults.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = userResults[0];

    // Build class recommendations from preferences

    let recommendedTypes = [];

    // fitness goal mapping
    if (user.fitness_goal === "Weight Loss") {
      recommendedTypes.push("HIIT", "Cardio", "Cycling");
    }

    if (user.fitness_goal === "Muscle Gain") {
      recommendedTypes.push("Strength", "Bodybuilding");
    }

    if (user.fitness_goal === "Flexibility") {
      recommendedTypes.push("Yoga", "Pilates");
    }

    if (user.fitness_goal === "General Fitness") {
      recommendedTypes.push("Circuit", "Functional");
    }

    // Time filtering

    let timeCondition = "";

    if (user.preferred_time === "Morning") {
      timeCondition = "AND HOUR(c.start_time) < 12";
    } else if (user.preferred_time === "Afternoon") {
      timeCondition = `
          AND HOUR(c.start_time) >= 12
          AND HOUR(c.start_time) < 17
        `;
    } else if (user.preferred_time === "Evening") {
      timeCondition = "AND HOUR(c.start_time) >= 17";
    }
    // Get user booking history

    const bookingHistoryQuery = `
        SELECT
          c.class_type,
          COUNT(*) AS total_bookings,
          AVG(COALESCE(b.rating, 3)) AS average_rating

        FROM booking b

        JOIN class c
          ON b.class_id = c.class_id

        WHERE b.user_id = ?
        AND b.status = 'CONFIRMED'

        GROUP BY c.class_type

        ORDER BY
          total_bookings DESC,
          average_rating DESC
      `;

    db.query(bookingHistoryQuery, [userId], (err, historyResults) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to fetch booking history",
        });
      }

      // add favourite historical classes
      historyResults.forEach((item) => {
        if (!recommendedTypes.includes(item.class_type)) {
          recommendedTypes.push(item.class_type);
        }
      });

      if (recommendedTypes.length === 0) {
        recommendedTypes = ["Yoga", "HIIT", "Strength", "Cardio"];
      }

      // Final recommendation route with all filters applied [hybrid of content-based and collaborative filtering]
      const recommendationQuery = `
            SELECT
              c.class_id,
              c.class_name,
              c.class_type,
              c.description,
              c.start_time,
              c.duration_minutes,
              c.max_capacity,

              u.first_name,
              u.surname

            FROM class c

            JOIN users u
              ON c.coach_id = u.id

            WHERE
              c.class_type IN (?)

            AND c.start_time > NOW()

            ${timeCondition}

            AND c.class_id NOT IN (
              SELECT class_id
              FROM booking
              WHERE user_id = ?
            )

            ORDER BY c.start_time ASC

            LIMIT 5
          `;

      db.query(
        recommendationQuery,
        [recommendedTypes, userId],
        (err, recommendations) => {
          if (err) {
            return res.status(500).json({
              message: "Failed to fetch recommendations",
            });
          }

          res.json(recommendations);
        }
      );
    });
  });
});

/* SIMILAR CLASS RECOMMENDATIONS [recommends based off other memeber activities]*/
app.get("/classes/:id/similar", (req, res) => {
  const classId = req.params.id;

  const query = `
      SELECT
        c.class_id,
        c.class_name,
        c.class_type,
        c.description,
        c.start_time,
        c.duration_minutes,
        c.max_capacity,

        u.first_name,
        u.surname,

        COUNT(*) AS recommendation_score

      FROM booking b1

      JOIN booking b2
        ON b1.user_id = b2.user_id

      JOIN class c
        ON b2.class_id = c.class_id

      JOIN users u
        ON c.coach_id = u.id

      WHERE b1.class_id = ?
      AND b2.class_id != ?
      AND b2.status = 'CONFIRMED'
      AND c.start_time > NOW()

      GROUP BY
        c.class_id,
        c.class_name,
        c.class_type,
        c.description,
        c.start_time,
        c.duration_minutes,
        c.max_capacity,
        u.first_name,
        u.surname

      ORDER BY recommendation_score DESC,
      c.start_time ASC

      LIMIT 5
    `;

  db.query(query, [classId, classId], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch similar classes",
      });
    }

    res.json(results);
  });
});

/* CHANGE PASSWORD */
app.put("/change-password", verifyToken, async (req, res) => {
  const userId = req.user.id;

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  if (!/[A-Z]/.test(newPassword)) {
    return res.status(400).json({ message: "Password must contain at least one uppercase letter." });
  }

  if (!/[0-9]/.test(newPassword)) {
    return res.status(400).json({ message: "Password must contain at least one number." });
  }

  // get current user
  const query = `
      SELECT *
      FROM users
      WHERE id = ?
    `;

  db.query(query, [userId], async (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Database error",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const user = results[0];

    // verify old password
    const match = await bcrypt.compare(currentPassword, user.password);

    if (!match) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    // hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // update password
    const updateQuery = `
        UPDATE users
        SET password = ?
        WHERE id = ?
      `;

    db.query(updateQuery, [hashedPassword, userId], (err) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to update password",
        });
      }

      res.json({
        message: "Password updated successfully",
      });
    });
  });
});

/* MANAGE MEMBERSHIP */
app.get("/my-membership", verifyToken, (req, res) => {
  const query = `
      SELECT
        u.id,
        u.plan_id,

        m.membership_id,
        m.name,
        m.price,
        m.period,
        m.tagline,
        m.highlight

      FROM users u

      LEFT JOIN membership m
        ON u.plan_id = m.membership_id

      WHERE u.id = ?
    `;

  db.query(query, [req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch membership",
      });
    }

    res.json(results[0]);
  });
});

// upgrade, downgrade or cancel membership
app.put("/my-membership", verifyToken, (req, res) => {
  const { membership_id } = req.body;

  const query = `
      UPDATE users
      SET plan_id = ?
      WHERE id = ?
    `;

  db.query(query, [membership_id || null, req.user.id], (err) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to update membership",
      });
    }

    // cancellation
    if (!membership_id) {
      return res.json({
        message: "Membership cancelled successfully",
      });
    }

    res.json({
      message: "Membership updated successfully",
    });
  });
});

/* CALENDAR EVENT */
app.get("/bookings/:id/calendar", verifyToken, (req, res) => {
  const bookingId = req.params.id;
  //fetch booking + class info
  const query = `
    SELECT b.booking_id, c.class_name, c.start_time, c.duration_minutes
    FROM booking b
    JOIN class c ON b.class_id = c.class_id
    WHERE b.booking_id = ? AND b.user_id = ? AND b.status = 'CONFIRMED'
  `;

  db.query(query, [bookingId, req.user.id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const booking = results[0];
    const startTime = new Date(booking.start_time); //create start and end times for calendar event
    const endTime = new Date(
      startTime.getTime() + booking.duration_minutes * 60000
    );
    //return event data for frontend calendar integration
    res.json({
      title: booking.class_name,
      start_time: startTime,
      end_time: endTime,
    });
  });
});

/* SERVER */
app.listen(3001, () => {
  console.log("Server running on port 3001");
});

export default app; // Make sure this export line is at the absolute bottom!
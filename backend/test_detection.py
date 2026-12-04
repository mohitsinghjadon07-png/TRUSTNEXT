import unittest

from main import analyze_rows


def make_row(timestamp, username, ip, success, device="device-a"):

    return {
        "timestamp": timestamp,
        "username": username,
        "source_ip": ip,
        "success": success,
        "device_id": device,
        "country": "Unknown",
        "user_agent": "Test agent"
    }


class DetectionTests(unittest.TestCase):

    def test_blank_ips_are_not_grouped(self):

        rows = [

            make_row(
                "2026-12-04T10:00:00Z",
                "user-a", "", "false"
            ),

            make_row(
                "2026-12-04T10:01:00Z",
                "user-b", "", "false"
            ),

            make_row(
                "2026-12-04T10:02:00Z",
                "user-c", "", "false"
            ),

            make_row(
                "2026-12-04T10:03:00Z",
                "user-d", "", "false"
            ),

            make_row(
                "2026-12-04T10:04:00Z",
                "user-e", "", "false"
            )
        ]

        events = analyze_rows(rows)["events"]

        for event in events:

            reasons = " ".join(event["reasons"])

            self.assertNotIn(
                "10-minute window",
                reasons
            )

            self.assertNotIn(
                "multiple usernames",
                reasons
            )


    def test_brute_force_detection(self):

        rows = [

            make_row(
                "2026-12-04T10:00:00Z",
                "alice", "203.0.113.8", "false"
            ),

            make_row(
                "2026-12-04T10:01:00Z",
                "alice", "203.0.113.8", "false"
            ),

            make_row(
                "2026-12-04T10:02:00Z",
                "alice", "203.0.113.8", "false"
            ),

            make_row(
                "2026-12-04T10:03:00Z",
                "alice", "203.0.113.8", "false"
            ),

            make_row(
                "2026-12-04T10:04:00Z",
                "alice", "203.0.113.8", "false"
            )
        ]

        events = analyze_rows(rows)["events"]

        detected = any(
            "10-minute window" in " ".join(event["reasons"])
            for event in events
        )

        self.assertTrue(detected)


    def test_invalid_success_value(self):

        rows = [

            make_row(
                "2026-12-04T10:00:00Z",
                "alice", "203.0.113.8", "maybe"
            )

        ]

        with self.assertRaisesRegex(
            ValueError,
            "invalid success value"
        ):

            analyze_rows(rows)


    def test_summary_statistics(self):

        rows = [

            make_row(
                "2026-12-04T10:00:00Z",
                "alice", "203.0.113.8", "true"
            ),

            make_row(
                "2026-12-04T10:01:00Z",
                "bob", "203.0.113.9", "false"
            )

        ]

        summary = analyze_rows(rows)["summary"]

        self.assertEqual(
            summary["total_events"], 2
        )

        self.assertEqual(
            summary["successful_logins"], 1
        )

        self.assertEqual(
            summary["failed_logins"], 1
        )

        self.assertEqual(
            summary["unique_identities"], 2
        )


if __name__ == "__main__":

    unittest.main()

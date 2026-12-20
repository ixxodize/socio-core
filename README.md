# SOCIO Core

Which conversations still need a reply? A customer can send three messages before anyone answers. Counting each one as a separate task makes a small inbox look much busier than it is.

SOCIO Core builds one queue entry per waiting conversation, oldest first. It runs locally in Node.js 22+ with no dependencies, network calls or API keys. This is an early standalone implementation. It includes no platform connectors.

## Try it

Run `node demo.js` from this folder. Run `node --test` for the test suite.

The demo uses synthetic events. The team replied to the DM. Two comments in a second thread are still waiting, so the output is

```json
[{"thread":"comment-2","since":3000,"count":2}]
```

## Integrate

Import `pendingReplies` from `./index.js` and pass an array of events. See [demo.js](demo.js) for a complete example.

| Field | Meaning |
| --- | --- |
| thread | Nonempty string unique across platforms, accounts and conversations. Split public threads by participant when replies address different people. |
| id | Nonempty message ID unique within the thread |
| role | Either customer or team. Exclude automated acknowledgements upstream. |
| at | Nonnegative Unix timestamp in milliseconds, as a safe integer |

A team reply clears all earlier messages in that thread. A later customer message reopens it. Equal timestamps keep the customer message pending for review. Duplicate IDs within a thread count once. Conflicting roles or timestamps for the same ID throw an error.

The result includes the first outstanding timestamp (since) and the number of outstanding customer messages (count). A thank-you can still appear in the queue. Review before responding. Partial exports may miss replies or understate wait times.

Use opaque identifiers. The result retains thread IDs, so keep it private. No message body is required.

## Contributing

Use synthetic examples only. Run the tests and include a regression case with any fix. Useful next steps include a streaming adapter and explicit handling for manually closed threads. Please keep platform credentials and actual inbox exports out of issues and pull requests.

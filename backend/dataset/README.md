# Dataset Directory

This directory stores the SMS dataset used to train and evaluate the SMS SHIELD Naive Bayes classifier.

## Supported Dataset
- **UCI SMS Spam Collection** (`SMSSpamCollection` or `spam.csv`)
- Source URL: https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip

## Supported CSV Formats
Uploaded or manually placed CSV datasets can use standard column name variations:
- `v1` and `v2`
- `label` and `message`
- `category` and `text`
- `class` and `sms`

Labels must map to `spam` or `ham` (case-insensitive).

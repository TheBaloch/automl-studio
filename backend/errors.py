# errors.py
# One exception type for "the user's data or request has a problem".
# Routes in main.py turn it into a clear 400 error message for the browser,
# while unexpected crashes still show up as 500 errors in the logs.


class UserFacingError(Exception):
    """An error whose message is safe and helpful to show to the user."""

    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code

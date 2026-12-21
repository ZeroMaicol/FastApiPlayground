class CustomerAlreadyExistsError(Exception):
    pass

class CustomerTypeMismatchError(Exception):
    pass

class CustomerNotFoundError(Exception):
    pass

class AssignmentNotAllowedError(Exception):
    pass

class AssignedUserNotFoundError(Exception):
    pass

class WrongAssignmentError(Exception):
    pass
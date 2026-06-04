@smoke @checkout
Feature: Checkout totals stay readable

  Background:
    Given a signed-in customer

   Scenario: Successful purchase
    When the customer adds a notebook to the cart
    And applies a discount code
    Then the order total should include tax
    And the receipt should show:
      | item     | qty | price |
      | notebook | 1   | 12.99 |

  Scenario Outline: Payment validation
    Given the customer pays with "<method>"
    Then the payment should be "<status>"

    Examples:
      | method | status   |
      | card   | accepted |
      | cash   | declined |

  """
  Multi-line notes also get decorated.
  """

  # Comments are dimmed and italicized.

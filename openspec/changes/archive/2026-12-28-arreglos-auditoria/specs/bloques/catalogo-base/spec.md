# Spec Delta

## ADDED Requirements

### Requirement: Brillo limitado
`brillo del LED` SHALL tratar un valor menor que 0 como 0 y uno mayor que 100 como 100, también cuando sale de una variable, una medida o una cuenta.

#### Scenario: Brillo que se pasa
- **WHEN** una variable vale 200 y se usa como brillo del LED
- **THEN** el LED queda al 100 %

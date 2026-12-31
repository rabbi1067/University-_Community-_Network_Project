package edu.ucn.association;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * SRP: HTTP transport layer only for Associations.
 * Matches frontend module: js/modules/associations.js
 */
@RestController
@RequestMapping("/api/v1/public/associations")
public class AssociationController {

    private final AssociationService associationService;

    public AssociationController(AssociationService associationService) {
        this.associationService = associationService;
    }

    @GetMapping
    public List<AssociationDto> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return associationService.listPublic(activeOnly);
    }

    @GetMapping("/{slug}")
    public AssociationDto getBySlug(@PathVariable String slug) {
        return associationService.getBySlug(slug);
    }
}
